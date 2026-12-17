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

Feature-first: everything for one domain lives in its feature folder, so a reader finds
it in one place. A feature may import another feature's code.

- `features/<domain>/` — `components/`, `hooks/`, `services/` (API calls), `types/`,
  `lib/` (framework-free logic) and `constants.ts` for that domain.
- `app/` — routing files only: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`,
  `not-found.tsx`, `route.ts` and their tests. Every component, hook, service, type and
  constant they use lives in the feature it's about, even when one route is its only
  user. Nothing outside `app/` imports from `app/`.
- Shared, domain-free code stays global: `services/` (request helpers), `lib/` (generic
  helpers), `hooks/` (generic hooks), `types/` (generic shapes) and
  `components/primitives/`.
- `lib/` and `*/lib/` are framework-free: no React, JSX or `next/*`.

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
