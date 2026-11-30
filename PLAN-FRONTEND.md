# Frontend plan: PR #367 review fixes

**Temporary document.** Carried to `chris/location-services-2-fe` by
`PLAN-ROUGH-CUT.md`. Delete once the frontend PR merges.

**Do not start this until the backend branch has merged.** The first task is
syncing to an API that does not exist yet, and the rest of the work sits on top
of that sync. `PLAN-BACKEND.md` describes what the API becomes.

This branch holds the whole frontend diff from PR #367 — the geolocation UI, the
tournament-creation/event-form restructure, and the loading-skeleton sweep.
**It is not being split further; that was decided against.** Roughly 118 files.

## 1. Sync to the backend's new contract

Three shape changes land from the backend branch:

- **Location is a nested object.** Create and update bodies take one `location` object (latitude, longitude, city, state_code) rather than four sibling fields, with an explicit null to clear it. The flat fields are gone.
- **`city` replaces `locality`** on the tournament. The geocode endpoint still returns `locality`, because that describes a provider result; the frontend maps `locality → city` at the boundary. Expect this asymmetry and do not try to "fix" it by renaming the geocode field.
- **`country` and `/api/v1/countries` are gone.** The rough cut already removed them from main's frontend on the backend branch, so this branch will conflict on those files when it rebases — `filter-sheet.tsx`, `tournament-filters.ts`, `getTournaments.ts`, `types/tournament.ts` and the tournament/results cards. Resolve towards this branch's geolocation version, keeping the country removal.

Main files: `frontend/src/features/tournament/types/tournament.ts`,
`frontend/src/features/location/types/location.ts`,
`frontend/src/app/admin/tournaments/new/_types/tournament-requests.ts`,
`frontend/src/app/admin/tournaments/new/tournament-request-helpers.ts`,
`frontend/src/features/tournament/services/getTournaments.ts`.

Do this first and get the suite green before taking on anything below.

## 2. "Use my location" must not clear the chip when location is unavailable

Reported in the PR description's own Problems list, and confirmed.
`frontend/src/features/tournament/components/filter-sheet.tsx:67-71`
(`requestMyLocation`) clears the searched place and resets the location search
*before* calling `geo.request()`. `useGeolocation`'s error path
(`frontend/src/lib/hooks/use-geolocation.ts:29-32`) leaves `point` null, so on a
denial or a timeout the user is left with no chip, no anchor and a disabled
radius slider — having lost the place they had already picked.

The selected place should survive a failed location request.

Related but **explicitly deferred to a separate bug ticket**: clicking the X
does not preserve the current selection in the filters. The author judged it to
apply across the board rather than to this feature. Leave it.

## 3. Remove the admin-specified city field

**Per design:** there is no admin-typed city. The tournament's city is always
the locality the geocoder returned, which is what the backend's repurposed
`city` column now holds.

`frontend/src/app/admin/tournaments/new/_components/tournament-fields.tsx:76-83`
is the field to remove. It also touches
`_types/tournament-draft.ts:45`,
`tournament-draft-helpers.ts:123` (`REQUIRED_TOURNAMENT_TEXT_FIELDS`),
`tournament-request-helpers.ts:47`, and the
"prefills city from a picked location only while city is blank" test at
`_components/new-tournament-form.test.tsx:181`, which stops being meaningful
once there is nothing to prefill into.

Note the two "country" traps listed in `PLAN-ROUGH-CUT.md` apply here too:
`tournament-draft-helpers.ts` and `tournament-request-helpers.test.ts` both
contain a *fencer* country that is unrelated and stays.

## 4. Geoapify attribution behind an (i) icon

**Per design.** `frontend/src/features/location/components/location-field.tsx:42-63`
currently renders the attribution as permanent small text under the field.

The `icon-swap` primitive added in this PR
(`frontend/src/components/primitives/icon-swap.tsx`) is a fit for the
disclosure.

**Keep the attribution text itself byte-identical** and change only how it is
disclosed. Geoapify's terms require visible attribution when results are shown;
a reveal-on-tap "i" is the common compromise and is usually accepted, but it has
not been confirmed against their terms yet — the author is checking separately.
Building it this way means reverting is one component if the answer comes back
no.

## 5. Populated value inside the box — creation form only

**Per design:** on the tournament creation form, once the location field is
filled, the value belongs inside the box, not in small text below it. Today it
is below: `_components/tournament-fields.tsx:72-74`.

**Constraint, decided: do not change `FilterSearchField`.**
`frontend/src/components/primitives/filter-search-field.tsx` has seven
consumers besides this one — the tournament, referee, pool, club and fencer
filter sheets, the add-referee dialog, and `location-field.tsx` itself. None of
them want this behaviour: in a filter sheet the chips above the fields already
show what is currently applied, and the author's reasoning was that the filter
menu needs no change at all.

So this is a single-use component for the creation form, composing
`FilterSearchField` and inheriting as much as possible from it so the two cannot
drift. Prefer rendering the filled state as a sibling that visually replaces the
input over reaching inside the primitive's label/input structure.

**If it turns out it cannot be done without reaching inside that structure,
stop and report it** rather than copying the primitive's markup into a fork.
That outcome means the primitive needs a `filled` slot after all, which is a
different and larger change than this one.

Per `CLAUDE.md`, `docs/DESIGN.md` is updated only if this sets a new *reusable*
practice. A one-off component for one form does not qualify; a new filled state
on a shared primitive would.

## Open, not yet decided

- **`COORDINATE_DECIMALS` in `frontend/src/lib/coordinates.ts:1`.** The reviewer nitted that 4 decimals (~11 m) is more precision than needed and 2 (~1.1 km) would do, against a radius slider that steps in 10-mile increments. Harmless either way and never resolved — ask before changing it. Note the backend formats the suggestion id with 6 decimals (`geocode/service.go:54`), which is a separate identifier and not a reason to match.

## Out of scope

- **The X-does-not-preserve-selection bug** — deferred to its own ticket (see section 2).
- **Hiding the location UI when the Geoapify free tier is exhausted**, raised by the reviewer on the PR. There is no quota signal from the backend to drive it; it needs backend work first and belongs on its own ticket.
- **Splitting this branch further.** Explicitly decided against.
- **Any backend change.** If the sync in section 1 reveals a backend defect, report it rather than fixing it here.

## Verification

From `frontend/`: `bun run lint`, `bun run build`, and the Jest suite.

The geolocation UI can be exercised without a Geoapify key: with
`GEOAPIFY_API_KEY` unset in dev the backend answers `/api/v1/locations` from an
embedded fixture (`backend/internal/features/geocode/fixture.go`, chosen at
`geocode/routes.go:32`), which is how the PR's screen recordings were made.

Report failures with their output rather than describing the work as done.
Commit in the repo's style (`[FE]` prefix, short imperative summary, the
session's attribution line). **Do not push.**
