---
paths:
  - "frontend/**"
---

# Frontend conventions

## Design source of truth

Read `docs/DESIGN.md` before writing or changing any UI, and follow it for tokens,
spacing, typography, and component anatomy. Do not introduce ad-hoc hex colors or
one-off spacing values. If `docs/DESIGN.md` is missing, stop and ask instead of
improvising a visual language.

A frontend change updates `docs/BOUTLINE.md` only when it changes what a feature
does, not how a screen looks or is built.

## Next.js

`frontend/AGENTS.md` warns that this Next.js version differs from training data.
Take it literally: check `frontend/node_modules/next/dist/docs/` before using an App
Router API you have not already seen used in this repo.

Server Components by default. Add `"use client"` only for a component that needs
state, effects, or browser APIs, and push it down to the leaf that needs it.

## Layout under `frontend/src/`

- `services/` — every API call and data source, in `services/<domain>/`. The base
  helpers (`api-request.ts`, `server-request.ts`, `get-all-pages.ts`) sit at its root.
- `lib/` — framework-free logic, one module per concern: no React, no JSX, no
  `next/*`. Generic helpers at its root, domain logic in `lib/<domain>/`.
- `hooks/` — shared React hooks.
- `types/` — shared types and API shapes, one file per domain.
- `components/primitives/` — the design-system primitives.
- `features/<domain>/` — `components/` and `hooks/` shared by more than one route.
- `app/` — routes. Code only one route uses sits beside it in `_components/`,
  `_hooks/`, `_types/` or `_lib/` (no `_services/`), and moves to the shared folder
  above once a second route or anything outside `app/` needs it. Nothing outside
  `app/` imports from it.

## TypeScript and styling

- Type the boundaries: props, API responses, route params. No `any`; use `unknown`
  plus a narrowing check.
- Module-level constants holding a value are SCREAMING_CASE: `PAGE_SIZE`, `STATUS_LABELS`,
  test fixtures like `TOURNAMENT`. Functions, components, `jest.fn()` doubles, mutable
  module state, `next/font` loaders, and names Next.js requires (`metadata`, `config`,
  `proxy`) stay camelCase.
- Tailwind utilities for styling. Reach for an existing token or a CSS variable in
  `globals.css` before writing an arbitrary value like `w-[437px]`.
- Run `bun run lint` on what you changed.
