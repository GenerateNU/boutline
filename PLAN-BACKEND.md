# Backend plan: PR #367 review fixes

**Temporary document.** Delete once the backend PR merges.

Branch `chris/location-services-1`, after `PLAN-ROUGH-CUT.md` has made it
backend-only. Everything here is backend plus the already-cut frontend
`country` removal; no other frontend work belongs on this branch.

Goal: land the geolocation backend with green `make lint`, `make vet`,
`make test` and `make test-integration`, and with the review feedback on PR #367
resolved.

## 1. Stop the Geoapify key reaching the logs

`backend/internal/features/geocode/geoapify.go:55-58` logs `err.Error()` when
the HTTP call fails, under a comment claiming the key is safe. It is not:
`http.Client.Do` returns a `*url.Error`, whose `Error()` embeds the full request
URL, and the URL carries `apiKey` as a query param (line 47). Every transport
failure writes the key to the log.

The reviewer (`Bartavius`, inline on line 58) spotted this and was right.

Fix the logging so only the transport failure's shape survives, and correct the
comment, which currently asserts the opposite of what the code does. The
mapping to 504 / 502 below it is sound and should not change.

## 2. Teach `StatusFor` about `errs.APIError`

`backend/internal/errs/public.go:59` switches only on the package sentinels, so
it never sees an `errs.APIError`. `HumaError` (`errs/huma.go:8`) calls it for
both the status and the client message. Net effect: the 502 and 504 that
`geoapify.go` builds, and their messages ("location search timed out",
"location search is unavailable"), are flattened into **500 / "internal server
error"** by the time a client sees them.

This is what the reviewer's question on
`backend/internal/features/geocode/test/service_test.go:158` ("should this be a
500? there's no other error codes, right?") was circling. The test is accurate
about today's behaviour, which is itself the defect.
`test/geoapify_test.go:102` passes because it asserts on the geocoder directly,
before the service swallows the status.

Note the blast radius before starting: `StatusFor` is shared by `HumaError` and
Fiber's `ErrorHandler` (`errs/api.go:97`) — deliberately, so the two paths
cannot drift. `toAPIError` already unwraps `APIError` for the Fiber path, so the
change brings Huma in line with Fiber rather than inventing new behaviour, but
it affects every route in the app. It needs tests of its own in
`backend/internal/errs/`, and the geocode service test that asserts 500 has to
be revisited rather than deleted.

## 3. Location becomes a nested object

**Decision: option B of the two discussed.** The create and update bodies take a
single nested `location` object — latitude, longitude, city, state_code —
instead of four sibling optional fields.

The question that led here was "can the service just require none or all four?"
It cannot. Two of the four are legitimately absent from real provider results:
`state_code` is null outside the US, and the locality is empty for a rural
address with no city. This PR already has a test asserting exactly that —
`test/geoapify_test.go:122`, `TestGeoapifyToleratesMissingAddressComponents`,
using a Hungary address with neither. Requiring all four would reject valid
picks.

What *is* atomic is latitude+longitude as the required core, with city and
state_code as labels that may only appear alongside them. The current API
enforces half of it: `requirePairedCoordinates` (`service.go:92`, `:354`) pairs
the coordinates, and `chk_tournaments_coordinates_paired` enforces it in the
database. The missing half is the converse — nothing today stops
`PATCH {locality: "Boston"}` landing on a tournament whose point is in Denver.

Nesting makes "none, or the whole group" the shape of the request rather than a
hand-written rule, lets Huma validate the sub-object, and resolves a caveat the
PR author already documented at `types.go:93`: *"There is no way to clear them:
an omitted field and an explicit null are indistinguishable here."* With a
nested object, omission means no change and an explicit null clears the
location. That matters more once city is part of the group (section 4), because
the present `city: ""` → "clear it" affordance would otherwise let someone blank
the city while the coordinates and state_code stay.

Files in scope: `tournament/types.go` (`TournamentCreateBody`,
`TournamentUpdateBody`, `TournamentResponse`), `tournament/service.go` (the
create path around line 92-107, `buildUpdate` around 344-379, and the
"provide at least one field to update" guard), `tournament/repository.go`
(the update column map, around 44-72).

Keep the coupling at the API boundary. Do **not** add a database check
constraint tying city to the coordinates: existing rows and
`backend/seeds/seed.sql` hold a city with no coordinates, so such a constraint
would fail on migrate. `chk_tournaments_coordinates_paired` stays as it is.

## 4. Repurpose `city`; drop the `locality` column

**Decision:** the tournament does not get a new `locality` column. The existing
`city` column is repurposed to hold the geocoder's locality, so the model is
city + state_code + latitude + longitude.

The migration has not merged, so this is an edit rather than a new migration.
`backend/migrations/20261129165901_add_tournament_location.sql` currently adds
latitude, longitude, locality and state_code; it should stop adding `locality`.
Regenerating it means `atlas.sum` must be re-hashed, or the "Schema drift" CI
job — currently green — breaks.

Also in scope: `tournament/model.go:57-64`, `tournament/repository.go:44` and
`:61-72`, `tournament/types.go` (response and both bodies),
`tournament/service.go:102-107` and `:344-364`, `backend/seeds/seed.sql` (it
inserts both `city` and `locality` today, lines 21 and 32), and the ERD in
`README.md:300`.

Two consequences to carry deliberately:

- **`city` already holds admin-typed free text on existing rows, with no coordinates.** So "city implies coordinates" is not true historically. Enforce the group at the API boundary for new writes and leave the existing data alone.
- **The geocode endpoint keeps its `locality` field name.** `geocode/types.go:6`, `geocoder.go:7`, `geoapify.go:91` and `fixture.go:37` describe a *provider result*, where "locality" is the accurate word — Geoapify's `city` property can be a town or a village. Renaming it would make the proxy misreport what the provider returned. The frontend maps `locality → city` at the boundary. `geocode`'s `country_code` is likewise the provider's field and is unrelated to the tournament `country` being removed.

## 5. Fix the two red CI jobs

**"Seed data"** fails on one stale test:
`backend/internal/tests/tournament_list_filters_test.go:134`,
`TestListTournamentCountriesAgainstRealDatabase`, still GETs
`/api/v1/countries`, which this PR removed from
`tournament/routes.go` — so it gets a 404 against the real database. It is a
leftover of the `country` removal and should go. It does not fail locally under
`make test-integration` because that run uses the fakes rather than a migrated
Postgres.

**"Lint & format"** fails only on `make format-check`. `gofmt -s` wants four
files: `internal/features/geocode/service.go`,
`internal/features/tournament/model.go`,
`internal/features/tournament/repository.go`,
`internal/features/tournament/types.go`. `golangci-lint` itself reports zero
issues.

## 6. Document the new environment variables

The reviewer asked for "the .env.example file" on
`backend/internal/config/geocoding.go:50`. There is no `backend/.env.example` in
this repo; the committed templates are `deploy/app/backend.env.example` and
`deploy/app/preview.env.example`, and `backend/README.md:116` claims every value
is listed in its table. None of the four new keys appear anywhere:
`GEOAPIFY_API_KEY`, `GEOAPIFY_BASE_URL`, `GEOCODING_TIMEOUT`, `GEOCODING_LIMIT`.

Add them to the README table (around lines 116-153) and to both deploy
templates, matching the surrounding style — each existing key carries a short
comment on what it is for and how to generate it.

**Refer to these variables by name only.** Do not read or print the contents of
any `.env*` file, including the committed examples.

## 7. Update `docs/BOUTLINE.md`

Per `CLAUDE.md`, it tracks features, rules, data, API and step status. The
nested `location` object, the repurposed `city` column, the dropped `country`
column and `/api/v1/countries`, and the new `/api/v1/locations` endpoint all
belong in it. `docs/DESIGN.md` does not change on this branch.

## Out of scope

- **"Deploy preview backend" stays red.** By decision. It crash-loops on `GEOAPIFY_API_KEY is required unless APP_ENVIRONMENT is dev or test` (`config/geocoding.go:49`), because preview's `APP_ENVIRONMENT` is neither and the droplet has no key. Getting a key is a separate PR; do not work around it by loosening the config check.
- **Rate limiting and response caching** for the billed geocoding endpoint — the TODO already at `geocode/service.go:31`.
- **Surfacing the free-tier quota to the frontend**, which the reviewer raised in the PR review body. It needs a quota signal the backend does not have; it pairs with the item above and belongs on its own ticket.
- **Any frontend work** beyond the `country` removal the rough cut already placed here.

## Verification

From `backend/`: `make lint`, `make vet`, `make test`, `make test-integration`.
From `frontend/`: `bun run lint`, `bun run build`, and Jest — this branch still
ships a frontend and must not regress it.

Report failures with their output rather than describing the work as done.
Commit in the repo's style (`[BE]` prefix, short imperative summary, the
session's attribution line). **Do not push.**
