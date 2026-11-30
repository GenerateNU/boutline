# Rough cut: split PR #367 into a backend branch and a frontend branch

**Temporary document.** Delete once the cut is made.

Branch `chris/location-services-1` (HEAD `e6bfe54`) is PR #367, 157 changed
files: 39 backend, 118 frontend, plus `docs/` and `README.md`. It is being split
so the backend can reach green CI and merge on its own, with the frontend
following afterwards.

Do the cut first, before any of the fixes in `PLAN-BACKEND.md`. Those land on
the backend branch once it is backend-only.

## The shape of the cut

Three decisions already made, which the cut has to honour:

1. The `/api/v1/countries` endpoint and the tournament `country` column are
   **removed, not deprecated.** So the backend branch has to carry the frontend
   changes that removal forces, or main's frontend breaks the moment the backend
   merges (`main:frontend/src/features/tournament/components/filter-sheet.tsx:57`
   fetches `/countries`, and its failure path renders "Couldn't load countries").
2. The frontend is **not** being split further. The whole frontend diff —
   geolocation UI, the tournament-creation/event-form restructure, the
   loading-skeleton sweep — travels together on one branch.
3. The backend branch's frontend must be a *working* frontend, not a
   half-reverted one.

### Why this is not a subtree revert

The obvious move — revert `frontend/` to main on the backend branch — is wrong,
because the forced `country` removal and the geolocation feature live in **the
same files**. `filter-sheet.tsx`, `tournament-filters.ts`, `getTournaments.ts`
and `types/tournament.ts` each contain both.

So the frontend on the backend branch is:

> **main's frontend, with tournament `country` surgically removed.**

Not "PR #367's frontend minus geolocation". Starting from main gives a
known-good base and a small, well-defined edit, instead of trying to subtract a
feature from files that interleave two changes.

## Steps

### 1. Preserve the current state as the frontend branch

Create it at the current HEAD *before* touching anything, so the full frontend
work is never only in the working tree:

```
git branch chris/location-services-2-fe
```

Do not push. Do not check it out yet.

### 2. Reset `frontend/` to main on the backend branch

On `chris/location-services-1`:

```
git rm -r --quiet frontend
git checkout main -- frontend
```

The `git rm` first is load-bearing: `git checkout main -- frontend` on its own
restores main's files but **leaves behind every file this branch added** (the
whole `frontend/src/features/location/` tree, `use-geolocation.ts`,
`coordinates.ts`, `icon-swap.tsx`, `event-form.tsx` and so on). Verify with
`git diff main --stat -- frontend` — it must be empty before step 3.

### 3. Remove tournament `country` from main's frontend

These are the files that reference the **tournament's** country. PR #367 already
did this removal, so `git diff main..chris/location-services-2-fe -- <file>` is
a useful reference for each — but take only the country-removal part of each
diff, never the geolocation part.

Delete outright:

- `frontend/src/features/tournament/lib/country-name.ts`

Edit:

- `frontend/src/features/tournament/lib/tournament-filters.ts` — `COUNTRY_CODE_PATTERN` (line 8) and the `country` parse (lines 14, 25)
- `frontend/src/features/tournament/services/getTournaments.ts` — the `country` filter param (lines 9, 22)
- `frontend/src/features/tournament/types/tournament.ts` — `country` on the response type (line 14) and the filters type (line 32)
- `frontend/src/features/tournament/components/filter-sheet.tsx` — the entire Country field: `loadCountries`, the `/countries` fetch, the country chip, the `country` submit param, and the `countryName` / `COUNTRY_CODE_PATTERN` imports (lines 12-13, 27-33, 44-47, 54-72, 82-84, 94-95, 101, 107-114, 126-137)
- `frontend/src/features/tournament/components/tournament-browser.tsx` — `country` in the parse, the request and the filter chips (lines 8, 27, 37, 43, 91)
- `frontend/src/features/tournament/components/tournament-browser-skeleton.tsx` — same, lines 11, 20, 26
- `frontend/src/features/tournament/components/tournament-card.tsx:21` and `tournament-results-card.tsx:20` — both build `location` from `[tournament.city, tournament.country]`
- `frontend/src/app/admin/tournaments/(dashboard)/[tournamentId]/_components/dashboard-header.tsx:14` — same pattern
- `frontend/src/app/tournaments/[tournamentId]/(tournament)/(sections)/(overview)/page.tsx:24` — same pattern, three fields

And the matching tests: `tournament-filters.test.ts` (lines 60-67),
`getTournaments.test.ts` (60-65, 73), `filter-sheet.test.tsx` (the country
cases throughout), `tournament-card.test.tsx:15`,
`tournament-results-card.test.tsx:15`, `dashboard-header.test.tsx` (16, 38, 46).

`frontend/src/components/primitives/tests/active-filter-chips.test.tsx` uses
`country` only as a sample query param (lines 6, 23-25, 32, 58). The primitive
itself is generic, so swap the sample for another param rather than deleting the
cases.

### Do not touch these — they are a different "country"

There is a competitor/fencer country that has nothing to do with the
tournament's, and it stays:

- `frontend/src/app/tournaments/[tournamentId]/_components/mock-country.tsx` and every `MockCountry` call site (`fencer-pool-dialog.tsx`, `result-row.tsx`, `club-card.tsx`, `fencer-card.tsx`) — a placeholder for a competitor country that is not stored yet
- `frontend/src/app/admin/tournaments/new/_components/fencer-draft-fields.tsx:73-76` — `fencer.country`
- `frontend/src/app/admin/tournaments/new/tournament-draft-helpers.ts:20` — `country: ""` inside `BLANK_FENCER`, despite the filename
- `frontend/src/app/admin/tournaments/new/tournament-request-helpers.test.ts:116` — "drops country" is about a fencer
- `frontend/src/lib/competitor-import/*` and `frontend/src/types/competitor-import.ts` — a CSV column

`frontend/src/app/admin/tournaments/new/_components/new-tournament-form.test.tsx:22`
(`country: "USA"`) is almost certainly a fencer fixture — confirm before
touching it.

### 4. Split the docs

- `docs/BOUTLINE.md` — product, data, API, lifecycle. **Stays on the backend branch.** It will need another pass for the nested-location and city decisions in `PLAN-BACKEND.md`.
- `docs/DESIGN.md` — visual and component practices only. **Revert to main on the backend branch**, keep on the frontend branch.
- `README.md` — the ERD diagram (`country` out, location columns in). **Stays on the backend branch**, and needs updating for the city decision.

### 5. Verify the cut

The backend branch must be green on the frontend too, since it still ships one:

- from `frontend/`: `bun run lint`, `bun run build`, and the Jest suite
- from `backend/`: `make lint`, `make vet`, `make test`

`git diff main --stat -- frontend` should now show only the country-removal
files from step 3 — roughly 15 files, none of them under
`frontend/src/features/location/`.

Two CI jobs stay red at this point and are fixed in `PLAN-BACKEND.md`, not here:
"Lint & format" (`gofmt -s`) and "Seed data" (a stale integration test).
"Deploy preview backend" stays red by decision.

## Afterwards

Commit on both branches. **Do not push and do not touch the PR description or
comments** unless asked — several past sessions on this branch ended with an
explicit "don't push anything".

Then `PLAN-BACKEND.md` runs on `chris/location-services-1`, and only once that
merges does `PLAN-FRONTEND.md` run on `chris/location-services-2-fe`.
