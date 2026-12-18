# boutline frontend

Next.js 16 App Router, React 19 and Tailwind 4 (see `.claude/rules/frontend.md`
for the conventions and `docs/DESIGN.md` for the design practices). Bun is the
only package manager; npm, yarn and pnpm write a competing lockfile.

## Running

```sh
bun install
bun run dev     # http://localhost:3000
bun run build   # production build
bun run start   # serve that build
```

The browser only calls same-origin `/api`, which Next rewrites to the backend,
so the backend needs to be running too. From the repo root, `make dev` starts
both.

## Checks

```sh
bun run lint        # ESLint
bun run typecheck   # next typegen, then tsc --noEmit
bun run test        # Jest
bun run test:watch
bun run test:ci     # what CI runs, with coverage
```

`make fe-check` from the repo root runs everything frontend CI runs.

## Configuration

Both values have a default, so the app runs locally with nothing set:

| Variable                         | Default                 | Purpose                                                  |
| -------------------------------- | ----------------------- | -------------------------------------------------------- |
| `API_PROXY_TARGET`               | `http://localhost:8000` | Backend the `/api` rewrite and server-side requests reach |
| `NEXT_PUBLIC_DEMO_TOOLS_ENABLED` | `false`                 | Shows the Demo launcher and demo fencer options          |

On Vercel the build fails without `API_PROXY_TARGET`. `NEXT_PUBLIC_DEMO_TOOLS_ENABLED`
is read at build time, so changing it needs a rebuild, and the backend serves
the demo routes only with its own `DEMO_TOOLS_ENABLED`. Vercel setup is in
[DEPLOYMENT.md](../DEPLOYMENT.md).

## Layout

```
next.config.ts                  the /api rewrite to API_PROXY_TARGET
src/proxy.ts                    session forwarding and the signed-in page guard
src/app/                        routes; a route's own code sits in _components/, _hooks/, _lib/, ...
src/features/<domain>/          components/, hooks/, services/, types/, lib/, constants.ts
src/components/primitives/      domain-free UI building blocks
src/hooks/                      domain-free hooks
src/services/                   request helpers and the proxy chain
src/lib/                        framework-free helpers, no React or next/*
src/types/                      domain-free shapes
```

Code starts in the route that uses it and moves into its feature once a second
route or feature needs it. Nothing outside `src/app/` imports from it.
