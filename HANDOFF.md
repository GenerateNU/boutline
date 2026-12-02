# Handoff

**Branch:** chris/location-services-2-fe · **HEAD:** c3ba0f91 · **Written:** 2026-12-01

## Goal
Finish PR #367's frontend review fixes (tracked in `PLAN-FRONTEND.md`, a temporary
document to delete once this frontend PR merges). Five slices; four are done and
committed. This handoff exists to explain why the fifth wasn't.

## Next action
Decide whether to accept the current below-the-field location presentation on the
admin tournament-creation form as final, or to scope a separate plan for adding a
`filled` slot to `FilterSearchField` — see Blockers below. Nothing else is pending.

## State
- **Done (slices 1-4, commit c3ba0f91):** dropped the stale `locality` field from
  `Tournament`; fixed "Use my location" to preserve an already-picked place on
  denial/timeout; wired the real location picker into the admin creation form with
  the nested `location` request body; moved Geoapify/OSM attribution behind a
  reveal-on-tap "(i)" disclosure. Verified: `bun run lint`, `bun run typecheck`,
  `bun run test` (176 suites / 1271 tests), `bun run build` all green from
  `frontend/`.
- **Not started / blocked:** slice 5 — showing the picked location's value *inside*
  the search box on the creation form (replacing the input), instead of as small
  text below it. See Findings and Blockers.

## Findings

**What slice 5 wanted:** per `PLAN-FRONTEND.md` §5, once a location is picked on the
creation form, the value should sit inside the field's box, not below it. The task
doc explicitly forbade touching `FilterSearchField` itself and explicitly allowed
"stop and report" as a valid outcome if the filled state can't be built by
composing the primitive from the outside.

**Dead end — do not retry without changing the primitive:** a sibling component that
visually overlays/replaces the input from the outside. `FilterSearchField`
(`frontend/src/components/primitives/filter-search-field.tsx:69-84`) renders its
`<input>` and trailing `SearchOutlined` icon as hardcoded direct children of its own
internal `<label>` (lines 71-84), with no `children`, slot, or render prop exposed.
The one `relative`-positioned container (line 69) is scoped internally to anchor the
suggestions dropdown — it's not something a caller can hook into. Building an overlay
anyway would require duplicating the primitive's own box styling (border, background,
radius, shadow, flex/gap) outside it, which is exactly the "copy-pasted fork" the task
doc said not to ship.

**Why this is a real blocker, not a skill gap:** the fix is adding a `filled` slot (or
equivalent prop) to `FilterSearchField` itself. That's a bigger, separate change: the
primitive has 7 other consumers plus `location-field.tsx` as a wrapping layer —
`referee-filter-sheet.tsx`, `add-referee-dialog.tsx`, `pool-filter-sheet.tsx`,
`fencer-filter-sheet.tsx`, `club-filter-sheet.tsx`, `filter-sheet.tsx` (tournament), and
`location-field.tsx`. None of them want a filled-state slot today (filter sheets show
picked values as `Chip` tags above the fields instead). Changing the primitive for one
new caller's benefit needs its own plan, not an improvised side effect of this slice.

**Current shipped state (not broken, just not slice 5's polish):**
`tournament-draft-fields.tsx` shows a picked location as small secondary text below
the field with a "Clear" button (built in slice 3). This works correctly and passed
all verification — it's a legitimate fallback, not a regression.

## Key files
- [frontend/src/components/primitives/filter-search-field.tsx](frontend/src/components/primitives/filter-search-field.tsx) — the primitive that would need a `filled` slot; lines 69-84 are the hardcoded input/icon structure with no injection point.
- [frontend/src/app/admin/tournaments/new/_components/tournament-draft-fields.tsx](frontend/src/app/admin/tournaments/new/_components/tournament-draft-fields.tsx) — current (slice 3) below-the-field presentation that slice 5 was meant to replace.
- [PLAN-FRONTEND.md](PLAN-FRONTEND.md) — the original task doc, §5. Still present in the repo; delete it once this frontend PR merges, per its own header.

## Decisions
- **Did not fork `FilterSearchField`'s markup to fake a filled state:** rejected
  because it would duplicate the primitive's styling outside itself and drift the
  moment the primitive's design changes — exactly the outcome the task doc called out
  as unacceptable. The alternative (add a `filled` slot to the primitive) was rejected
  *for this slice* only because it's a larger change touching 7+ other consumers and
  needs its own scoping, not because it's wrong — it's the likely real fix later.

## Blockers and open questions
- **Needs a product/design decision, not an engineering one:** is the below-the-field
  presentation acceptable to ship as the permanent state, or does the creation form's
  filled-location UX matter enough to justify adding a `filled` slot to
  `FilterSearchField` (impacting 7+ other consumers' review)? Nothing in this repo
  answers that; it needs a human call.

## Verification
From `frontend/`, all green as of c3ba0f91:
```
bun run lint        # clean
bun run typecheck   # clean
bun run test         # 176 suites, 1271 tests passing
bun run build        # succeeds (one pre-existing, unrelated font warning)
```
No command to run for slice 5 — no code was written for it.
