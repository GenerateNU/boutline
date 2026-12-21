# Boutline

Boutline runs fencing tournaments end to end. An organizer sets up a tournament
and its events, and fencers are placed into pools. Pool results seed a
direct-elimination tableau, and referees score every bout live from a phone while
everyone else follows along.

This document is the build plan. Each chapter is one step, in the order they are
built: what the step is for, what it consists of, and what must be true before the
next step starts. Steps already built stay in the document as the spec for how they
behave. The appendices hold the reference material every step relies on.

It covers what Boutline does: its features, rules, data and API, and the tickets
behind each step. Screens get a general description of what they show and let
people do, not how they are built or styled; that lives in `DESIGN.md` and the code.

## How to read this

Every chapter and subsection carries a status:

- **Completed**: built and working against the real API.
- **Partial**: some of it is built; the section says which part.
- **Planned**: in the current scope, specified here, not yet in code. Treat it as
  the proposed design and amend it through review.
- **Next in line**: wanted, but outside the current scope. It is the first thing
  picked up once the current scope is done.
- **Out of scope**: wanted, but not planned for the current scope.

| Part | Chapters | Status |
| --- | --- | --- |
| Built | 1 Platform · 2 Data and API · 3 Accounts · 4 Browsing tournaments · 5 Live scoring · 6 Pinning | Completed or Partial |
| Current scope | 7 Identity and access · 8 Schema corrections · 9 Bout integrity · 10 Tournament setup · 11 Pools · 12 Direct elimination · 13 Results · 14 Live updates | Planned |
| After the current scope | 15 Bout clock · 16 Cards · 17 Withdrawal | 15 and 16 Partial (pulled ahead for local tournaments), 17 Out of scope |

A planned chapter's "Done when" list gates the backend work of the next chapter.
Frontend work against placeholder data can run ahead of its chapter, and a chapter
is Completed only once its screens use the real API.

Update this document when what a feature does changes: a new feature, endpoint,
rule or lifecycle, or a step changing status. A frontend change to layout, styling,
components or implementation doesn't need an update here.

Fencing terms (tableau, seed, cut, bye, priority, and so on) are defined in §A.3.

## The tournament day

The whole product, in the order an organizer meets it:

1. **Set up.** An organizer logs in and creates a tournament with its events,
   fencers and staff (chapter 10). Each tournament gets a six-character join code.
2. **Check in.** On the day, admins mark fencers present and start the tournament
   (§10.5).
3. **Pools.** Boutline proposes pools for each event: equally strong, with
   clubmates apart. The admin adjusts and saves them, and assigns referees
   (chapter 11).
4. **Fence.** Each referee opens a bout on a phone and scores it touch by touch.
   The referee ends it once a fencer reaches the winning score (chapter 5). Spectators follow
   along live (chapter 14).
5. **Tableau.** When pools end, their ranking seeds a direct-elimination bracket.
   Each winner advances as soon as their next opponent is known (chapter 12).
6. **Results.** The final placings are published, and an admin exports them to the
   ratings authority (chapter 13).

Anyone can browse public tournaments without an account, or open a private one by
typing its code (chapter 4).

---

## 1. Platform

**Status:** Completed.

**What it is:** the monorepo, the local dev stack, the checks every PR must pass,
and the pipelines that put a PR in a preview environment and a release in
production. No user sees this chapter, but every other chapter depends on it.

### 1.1 Repository and stack

**Status:** Completed.

- `frontend/`: Next.js 16 App Router, React 19, TypeScript, Tailwind 4, Bun
  (the only allowed package manager).
- `backend/`: Go + Fiber with Huma for typed routes and the OpenAPI spec. Layered
  and feature-first under `backend/internal/features/<name>/`, with one file per
  layer (types, model, repository, service, routes).
- `deploy/`: the production and preview compose files and scripts.
- `docs/`: this document, and `DESIGN.md` for the visual language and UI
  conventions.
- The root `Makefile` wraps both halves: `make setup`, `make dev` (starts the
  backend stack and the Next dev server), `make test`, `make check`, and `db-*`
  helpers.

### 1.2 Local dev stack

**Status:** Completed.

`backend/docker-compose.yml` runs the API (port 8000), Postgres 17, Redis 7 and a
one-shot Atlas migrate container. A `test` profile runs the integration tests
against the live database. `make dev-up` / `dev-down` / `dev-reset` / `dev-seed`
manage it, and the Next dev server runs on the host.

### 1.3 Schema and migrations

**Status:** Completed.

- The GORM models are the desired state. `cmd/atlasloader` loads every model, plus
  the trigram indexes in `fuzzy_search.sql`, and `atlas migrate diff` generates
  the migration from them. Every new model is registered in the atlasloader.
- A generated migration that makes a column required, or unique, on a table that
  may already hold rows gets a hand-written backfill between adding the column and
  enforcing it, so a populated database upgrades. `atlas migrate hash` re-signs it.
- `make schema-diagram` regenerates the ER diagram in the root README from the
  migrations. CI fails if it is stale, so the diagram is never edited by hand.
- `backend/seeds/seed.sql` is idempotent (fixed UUIDs, `ON CONFLICT DO NOTHING`).
  It holds 29 users (password `password123`), 33 tournaments (one of them a
  demo), their staff, 9 events, 154 competitors, pool stages, pools, 214
  bouts, two drawn tableaus and their touches. The data is coherent: a tableau is drawn only once its pool
  stage has ended, every fencer in a started stage is in a pool, ended bouts
  have a winner at the target, and fencers fit their event's age and gender.
  Fall Open is mid-day with an event at each stage; Harbor Cup has just started,
  its pools drawn and nothing fenced; Spring Regional's referees,
  clubs, fencers, pools and pool results each run past one page.

### 1.4 Continuous integration

**Status:** Completed.

| Workflow | Runs |
| --- | --- |
| `backend-ci.yml` | golangci-lint, `gofmt -s`, `go mod tidy` check; tests with coverage; Atlas validate and a model-vs-migration drift check; the README diagram check; the seed applied twice against Postgres (fails if a table is empty or the rerun inserts rows), then the DB-backed integration tests with `-race`; a Docker image build |
| `frontend-ci.yml` | `bun run lint`, typecheck, Jest with coverage, `next build` |

PRs need review from `@GenerateNU/boutline-approvers` (CODEOWNERS). The PR
template asks for the issue, a screen recording for frontend work, an overview and
how to test it.

### 1.5 Previews and production

**Status:** Completed.

- **Previews** (`preview.yml`): every PR gets its own backend container, database,
  Redis and JWT secret on the shared DigitalOcean droplet, at
  `boutline-pr-<n>.<preview domain>`. A sticky PR comment links its `/docs`.
  `preview-cleanup.yml` tears it all down when the PR closes.
- **Production** (`deploy-production.yml`): merging to `main` deploys nothing.
  Publishing a GitHub Release builds and pushes the backend and migrate images,
  runs migrations, starts the new container, and polls `/healthcheck` until it
  reports the released commit. It then deploys the frontend to Vercel. A manual
  dispatch with a `ref` rolls back.
- Caddy on the shared droplet terminates TLS. Containers cap their logs (10 MB × 3)
  and superseded images are removed by name. Production data has no backups yet,
  deliberately. `deploy/README.md` and `DEPLOYMENT.md` have the details.

### 1.6 Tests

**Status:** Completed.

- **Backend:** each feature has service and route tests over fake repositories
  (`internal/features/<name>/test/`). `internal/tests/` holds integration tests
  through the real app: routing, OpenAPI security and the auth middleware, plus
  DB-backed login, search and list-filter tests. Those skip without Postgres;
  `REQUIRE_DB=1` makes them fail instead, as CI does.
- **Frontend:** Jest with Testing Library, covering the proxy, the API client and
  services, auth actions, and the screens' components. No browser end-to-end tests
  yet.

### 1.7 Demo scenarios

**Status:** Completed. **Issue:** #484.

Presenting the app needs a tournament at a chosen moment, not one fenced by hand.
Any signed-in user can create a scenario. Demo tools are off unless two environment
variables turn them on: the backend's `DEMO_TOOLS_ENABLED=true` registers the demo
routes (without it every demo route answers 404), and the frontend build's
`NEXT_PUBLIC_DEMO_TOOLS_ENABLED=true` shows the floating Demo button and registers demo
fencers from a prefilled creation form. Every demo route answers
403 to a signed-out caller.

**`POST /api/v1/demo/scenarios`** takes `{scenario, referee_email?}` and returns 201 with
`{tournament_id, event_id, code, name, referee_email, focus: {pool_id?, bout_id?}}`.
`scenario` is one of the following; an unknown value is a 422. `referee_email` defaults to
`jordan.lee@boutline.dev` and is trimmed and lower-cased. It must be the caller's own account or one of the five seeded sign-in accounts (§1.3), so no one is enrolled unasked; anything else is the same 400, which doesn't say whether the account exists. The call also records the
tournament in `demo_tournaments` (below), in the same transaction.

| Scenario | Frozen at | Focus |
| --- | --- | --- |
| `created` | Pending tournament, 20 of 24 fencers checked in, no stages | none |
| `pools_started` | Active, 4 pools of 6 (60 bouts), the first 3 bouts of every pool ended | pool 1, bout 4 |
| `pools_one_left` | Every pool bout ended but the last one | pool 4, bout 15 |
| `de_started` | Pool stage confirmed, 16 of 24 fencers drawn into a tableau, the first 2 round-of-16 bouts ended | round-of-16 bout 3 |
| `de_final` | Every tableau bout ended but the final | the final |

**Data rules.**

- Every call writes fresh rows in one transaction (a taken join code retries with a new
  one, then gives up with a 500), so scenarios never share state and several can be
  made at once. Each is a private tournament named `Demo · <label> · <CODE>`; spectators
  join it by code. Its single event is Men's Épée (épée, male, senior, open) with 24
  fencers from six clubs, results favouring the stronger fencer from a fixed seed.
- The caller is the tournament's admin. `referee_email`'s account is added as its
  referee, or is just the admin when it is the caller.
- Ended bouts were fenced untimed by that referee, one 1-point touch row per point, one
  after another and ending a few minutes before the call. Pool bouts go to 5 and
  tableau bouts to 15, both 180 s. Every scenario but `created` has an active tournament and an `active` event, started with its pool stage.
- Pools, and bouts still to fence, have no referee: whoever starts one first claims it
  (§2.8), so any staff device can carry on from the focus bout.

**Demo tournaments.** The `demo_tournaments` table marks which tournaments are demos:
`tournament_id` (primary key), `event_id` (unique), `referee_id`, `scenario`
(checked against the five values above), `created_at`, `updated_at`. Deleting the
tournament, the event or the referee's user deletes the row. Demos created before the
table existed are not recognized and have no demo tools.

- **`GET /api/v1/demo/tournaments`** takes `limit` (default 5, max 20; otherwise 422) and
  `offset`, and returns 200 `{data, total, limit, offset}`: the demos the caller is staff
  on (any role), newest first. Each is `{tournament_id, event_id, code, name,
  referee_email, created_at}`.
- **`GET /api/v1/demo/tournaments/{id}`** returns the summary plus `stage`,
  `focus: {pool_id?, bout_id?}` and `can_reset` (true for the tournament's admins). A
  malformed id is a 422; a tournament that isn't a demo, or that the caller isn't staff
  on, is the same 404.
- **`PUT /api/v1/demo/tournaments/{id}/scenario`** takes `{scenario}` and returns 200 with
  the same body as create. Only the tournament's admins may reset: referee staff get a
  403, and a non-demo or non-staff caller the same 404 as above; an unknown scenario is a
  422.

**Reset.** Resetting replaces the demo event's fencers, pools, tableau, bouts and touches
with those of the chosen scenario, forward or backward. The tournament id, join code,
event id, visibility, location, creator and staff stay, so every open link and device
keeps working; the tournament is renamed `Demo · <label> · <CODE>` and its and the
event's status and times follow the scenario. Other events an admin added are left
alone. A bout open on a referee's phone disappears with the reset. Resets take a row
lock on the demo, so concurrent ones queue and the last wins.

**Story stages.** A demo's stage is derived from its data, not stored, so it stays right
after fencing by hand. First match wins:

| Stage | When | Focus |
| --- | --- | --- |
| `finished` | The event has ended, or it has a tableau and every tableau bout has ended | none |
| `final` | The next unfinished tableau bout is the final (round of 2) | that bout |
| `tableau` | The event has a tableau and an earlier round still has an unfinished bout | that bout |
| `setup` | No pool stage yet, or it hasn't started | none |
| `pools` | A pool bout is unfinished | that pool and bout |
| `pools_done` | Every pool bout has ended and there is no tableau | none |

The next bout is the active one if any, else the first by position: pool slot then pool
number, or the largest round first then slot.

**The Demo button.** For signed-in users, every screen has a draggable floating Demo
button that opens a sheet with three tabs. *This demo* shows
only when the URL names a tournament that is a demo the user is staff on, or after
picking one in *Your demos*: its name, stage, join code, the referee's sign-in account,
shortcuts to the tournament, event, focus pool and bout screens and the spectator
view, a short guide per device (admin laptop, referee phone, spectator devices) for
the current stage, and, for admins, a jump to any stage (confirmed with a second tap).
*New demo* lists the scenarios with a referee email field, plus a Fresh card that
prefills the tournament creation form with a sample tournament and two events, and still
offers a CSV of the 24 demo fencers to download. After Continue saves them, those fencers
are registered in every event and 20 of each event's 24 are checked in. If that fails, the
form still opens the dashboard and a toast says to import the CSV in Add Fencers.
*Your demos* lists the user's recent demos. Creating a scenario sends the user straight
to the page to act on, so several can be prepared before presenting: the tournament
dashboard for `created`, the focus pool's admin page for the pool scenarios and the
focus bout's referee screen for the tableau scenarios. A jump to a stage lands the same
way, refreshing the page when it is already there.

---

## 2. Data and API

**Status:** Completed.

**What it is:** every entity in the domain (Appendix A) has a table, CRUD routes
and its basic state machine. Later chapters add the rules that make these
entities behave like a fencing tournament: who may act, what follows from a bout
ending, how pools and brackets are generated.

### 2.1 Server

**Status:** Completed.

- Routes live under `/api/v1`. `GET /healthcheck` (outside it) returns the status,
  name, version and environment; the production deploy polls it.
- The OpenAPI spec is at `/openapi.json` and Swagger UI at `/docs`.
- Middleware, in order: recover, logger, CORS (origins from `APP_ALLOWED_ORIGINS`),
  the login and signup rate limiter (§7.4, those two paths only), compress, helmet,
  then the auth middleware (§3.2).
- `APP_ALLOWED_ORIGINS` is required unless `APP_ENVIRONMENT=dev` is set explicitly,
  and a `*` entry is refused outside dev; the server won't start otherwise.
- Read and write timeouts are 30 seconds, idle 120 seconds, and the request body
  limit is 4 MiB.
- Postgres and Redis are pinged at startup, and the server shuts down gracefully
  on SIGINT/SIGTERM. Redis holds the cached reads (§14.3); the auth rate limit is
  in memory (§7.4).
- Conventions (errors, pagination, search) are in Appendix B.

### 2.2 Tournaments

**Status:** Completed. Setup fields and lifecycle rules are §10.1; visibility is §7.3.

A tournament is a dated competition that holds events and staff, with a join code
for sharing it privately.

- `tournaments`: `name` (1–120), `visibility` (`private` | `public`, default
  private), `code` (unique), `status` (`pending` | `active` | `ended`),
  `created_by` (user), `start_time`, `started_at`, `completed_at`, `venue`
  (free text, optional), `city`, `country`, `latitude`, `longitude`,
  `state_code` (where the tournament actually is; see below),
  `sanctioning_authority` (`asa` | `usfa` | `usacfc` | `ncaa` | `njsiaa`,
  optional).
- **Join code:** six characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, which
  leaves out the look-alikes 0/O and 1/I/L. Generated with `crypto/rand` and
  retried up to five times on collision. Lookup is case-insensitive and trims
  whitespace.
- **Where a tournament is:** `venue` is an admin-supplied display string (so
  e.g. an admin can pick an address in Roxbury Crossing and still call the
  tournament "Boston"). `city`, `country`, `state_code`, `latitude` and
  `longitude` form one group that arrives together from the location picker
  (§2.2a) and are what the state, country and distance filters (§4.2) query
  against: `latitude` and `longitude` are both null or both set together,
  `state_code` can be null outside the US, `country` is an ISO 3166-1
  alpha-2 code and null when unset, and `city` can be null for a rural
  address with no locality. Create and PATCH bodies take this group as a
  single nested `location` object (`{"latitude", "longitude", "city",
  "state_code", "country_code"}`); the API response stays flat, with these
  five as top-level fields (`country_code` becomes `country`). On PATCH,
  omitting `location` leaves it unchanged and `"location": null` clears all
  five fields at once.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/tournaments` | create; the code is server-generated. Also accepts a top-level `city`, deprecated and ignored — kept only so the frontend still on main doesn't 422; removed once that caller moves to `location.city` |
| GET | `/tournaments?q&status&visibility&start_from&start_to&club&country&state&near&radius_mi&mine&limit&offset` | fuzzy name search; filters by status, visibility, a `start_time` window, a club (any competitor whose primary or secondary club matches exactly), an exact ISO 3166-1 alpha-2 country code, an exact, case-insensitive USPS state code, and a great-circle radius in miles (`radius_mi`, default 100) around a `near=latitude,longitude` point. `mine=true` keeps only tournaments the caller created or holds a `tournament_users` row in; it needs a signed-in caller (anonymous gets 403). For a signed-in caller each row carries their `role` (`admin`, `referee`, or null) |
| GET | `/countries?visibility&limit&offset` | distinct countries with at least one tournament, each with its tournament count; `visibility` optionally restricts the count to that visibility; `limit` defaults to 250, capped at 250 |
| GET | `/tournaments/{id}` | |
| GET | `/tournaments/code/{code}` | open by code; for a private tournament, also unlocks it for this browser session by setting a `boutline_unlocked_code_{CODE}` cookie (§7.3) |
| PATCH | `/tournaments/{id}` | name, visibility, start_time, venue, sanctioning_authority, location (an empty string clears venue; `location` as a nested object replaces city/country/state_code/latitude/longitude as a group, `null` clears the group); also accepts the same deprecated, ignored top-level `city` as POST; 409 once ended |
| POST | `/tournaments/{id}/start` | `pending → active` |
| POST | `/tournaments/{id}/complete` | `active → ended` |

Tournaments cannot be deleted (on purpose; soft delete is under consideration).

### 2.2a Location search

**Status:** Completed.

Proxy endpoint wrapping a Geoapify API call. Serves location autocomplete to
the tournament filters (§4.2) and the creation form (§10.1).

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/locations?q&limit` | suggestions for `q`, 3 characters minimum; `limit` defaults to 5, capped at 10. Each result carries a display `label`, `locality`, `state_code` (empty outside the US), `state`, `country_code`, `latitude`/`longitude` and `result_type` — the geocoding provider's own field names, not tournament concepts. Nothing is stored server-side. |

With no `GEOAPIFY_API_KEY` set, prod panics, but dev/test fall back to
an embedded fixture for reproducability without Geoapify calls.

The tournament's own `city` field (§2.2) is filled in from a result's
`locality` at the application boundary, when the picker writes a chosen
result into the tournament; the proxy itself never touches a tournament.

### 2.3 Tournament staff

**Status:** Completed (API only). The Staff screen and guards are §10.3.

Staff are the users who run a tournament, each with one role in it (§3.1).

`tournament_users`: primary key `(user_id, tournament_id)`, `role`
(`admin` | `referee`). The rows are deleted when either the user or the tournament
is deleted.

| Method | Path | |
| --- | --- | --- |
| POST | `/tournaments/{id}/users` | add `{user_id, role}`; 409 if already a member, naming the role they hold (a person has one role per tournament; an admin can still referee a pool they're assigned to) |
| GET | `/tournaments/{id}/users?role&q&email&status&event&pool&bout&limit&offset` | list; each member carries first and last name, `status` (`occupied`: running a started pool or an active bout here; `scheduled`: down for an upcoming bout or an unfinished pool; else `available`) and `assignment` (the bout they referee now, else the next one, active first, then by pool start and time; null if none): `bout_id`, `bout_status`, `event_id`, `event_name`, `pool_id` and `pool_number` (null for a tableau bout), `pool_referee` (they referee the whole pool, not only this bout), `round_size` (null for a pool bout), `bout_number` and `bout_count` (its slot and the bouts in its pool or tableau round), `strip`, `start_time`, and both `fencers` (`competitor_id`, names, `club`, `score`, null while the bout is upcoming). `q` is a fuzzy name search; `status` is one of the three values; `event` keeps members refereeing a pool or bout of that event; `pool` keeps members refereeing that pool or one of its bouts, finished or not; `bout` keeps the member refereeing that bout (400 for a malformed id). Only the tournament's admins get each member's `email` and may filter by part of it (`email`, ignoring case; 403 for anyone else). Emails are PII, and the app keeps email search switched off (§4.6) |
| PATCH | `/tournaments/{id}/users/{user_id}` | change role |
| PUT | `/tournaments/{id}/users/{user_id}/assignment` | move a referee: clear `from` if still theirs, assign `to`, in one transaction (§10.3) |
| DELETE | `/tournaments/{id}/users/{user_id}` | remove; also clears them from the tournament's upcoming bouts and unstarted pools, 409 while they're running a pool or bout |
| GET | `/tournaments/{id}/role` | the caller's role, `{"role": "admin" \| "referee" \| null}`; null when they're signed out, aren't on the staff, or the tournament is unknown. A public read: the token is used when sent |

### 2.4 Events

**Status:** Completed (CRUD). Attributes are §8.5; lifecycle is §10.2.

An event is one competition inside a tournament, such as "Y14 Men's Foil". Each
event runs its own pools and tableau.

`events`: `tournament_id`, `name` (1–200), `format` (only
`pool_then_direct_elimination`, set by the server), `status` (`upcoming` | `active`
| `ended`), `start_time`, `started_at`, `completed_at`, and the attributes in §8.5:
`type`, `weapon`, `gender`, `age_category`, `rating_limit` (each optional, so older
events stay valid) and `qualifier` (boolean, default false). `rating_limit` is one of
`open`, `div_1a`, `c_and_above`, `b_and_under`, `c_and_under`, `d_and_under`,
`e_and_under` or `unrated`. `age_category` is a USA Fencing age category: `u9`,
`y10`, `u11`, `y12`, `u13`, `y14`, `senior`, `u15`, `cadet`, `junior`, `u23`,
`cadet_u16`, `u17`, `u18`, `veteran` (40+), `veteran_40`, `veteran_40_59`,
`veteran_abc`, `veteran_50`, `grand_veteran`, `veteran_60` or `veteran_70`; `y8` and
`open` predate that list and stay valid. `POST /events` and `PATCH /events/{id}` accept the six
attributes; the responses return them. `PATCH /events/{id}` also takes `clear`, a
list of `type`, `age_category` and `rating_limit` to set back to empty; a field can't
be both set and cleared in one request.

`POST /events` (tournament must exist and not have ended; 409 once it has), `GET /events?tournament_id&status`,
`GET /events/{id}`, `PATCH /events/{id}` and `DELETE /events/{id}` (both only while
`upcoming`; delete cascades to pool stages, but see §8.2). An event has no
transition routes: it goes `active` when its pool stage starts and `ended` when its
DE final ends (§10.2).

`GET /competitors/{id}/events` (public, unpaginated) lists the events a competitor's
fencer is entered in within its tournament: every event with a competitor row
sharing their name (case-insensitive), birthdate and gender, since entries are one
row per event (§8.4). Earliest start first, unscheduled last; 404 for an unknown
competitor.

### 2.5 Competitors and clubs

**Status:** Completed (CRUD). One competitor per event is §8.4.

A competitor is a fencer entered in a tournament, with a rating and a club. Clubs
are not a table of their own; a club is the set of distinct `team` values.

- `competitors`: `tournament_id`, `first_name`, `last_name`, `rating` (`A`–`E`,
  `U` = unrated, default U), `team` (free-text club, `''` when none), `user_id`
  (the account that created the row; `SET NULL` when that user is deleted).
- `POST /competitors` (the tournament must exist; the caller becomes `user_id`).
- `GET /competitors?q&tournament_id&eventId&rating&gender&birthdate&division&checkedIn&team&exactTeam&weapon&ageCategory&ids`:
  fuzzy name search, alphabetical when there is no `q`, exact match on others,
  `weapon` and `age` come from a sub-query, and `checkedIn=true|false` keeps only
  fencers who are or aren't checked in. `team` matches any team containing it,
  case-insensitively; `exactTeam=true` makes it match the whole name exactly.
- `GET /competitors/{id}`, and `PATCH /competitors/{id}` (an empty `team` clears it).
  `PATCH` also takes `{"checkedIn": bool}`, admin only (403 otherwise): true sets
  `checked_in_at` to now, false clears it (§10.5). Responses include `checkedInAt`
  (string or null).
- `DELETE /competitors/{id}`: tournament admins only (§7.2); 409 once the
  competitor has fenced a bout.
- Batch endpoints, all `POST`, admin of the body's `tournamentId` only (403
  otherwise), 1 to 5000 items per request: `/competitors/batch-check-in`
  (`{tournamentId, ids, checkedIn}`), `/competitors/batch-delete`
  (`{tournamentId, ids}`) and `/competitors/batch-create`
  (`{tournamentId, competitors}`, each item shaped like `POST /competitors`). They
  apply what can be applied: the response is 200 with `succeeded` ids and `failed`
  `{id, message}` (create: `created` in request order and `failed` `{index,
  message}`), even when every item fails. Each item is atomic on its own, with no
  shared transaction. An id that is unknown or in another tournament fails as
  "competitor not found"; a fencer who has fenced a bout can't be deleted; a
  duplicate member number or an event outside the tournament fails only that item.
- `GET /tournaments/{id}/teams?q`: the tournament's clubs with a fencer count each,
  fuzzy-searchable, leaving out fencers with no club.
- `GET /clubs?q&limit&offset`: every club across all tournaments, built from
  `primary_club` and `secondary_club` (not `team`), with a fencer count each and
  fuzzy search. It feeds the tournament search's Club filter.

### 2.6 Pool stages and pools

**Status:** Completed (CRUD and manual transitions). Generation and results are
chapter 11.

A pool stage is an event's round-robin round. A pool is one group of fencers in it,
each with a referee.

- `pool_stages`: `event_id` (unique, so one per event), `max_competitor_per_pool`
  (≥ 4), `status`, `start_time`. `pools`: `pool_stage_id`, `referee_id`, `number`, `strip`,
  `start_time` (scheduled), `started_at`, `completed_at` (§11.1). `bouts.pool_id`
  links a pool's bouts to it.
- Pool stage routes: CRUD (`POST` is idempotent per event: 201 with the new one,
  200 with the event's existing one whatever its status; edit and delete only
  while `upcoming`; delete is a 409 once a pool has bouts), plus:
  - `POST /pool-stages/{id}/start`: `upcoming → active`, and only with at least
    one pool. Starting any of the stage's bouts does this automatically (§11.4).
    Either way the stage's upcoming event goes `active` at the stage's `started_at`.
  - `POST /pool-stages/{id}/end`: `active → ended`, and only when every pool has
    completed.
  - `POST /pool-stages/{id}/confirm`: admin only. Needs every pool to have a bout
    and every bout ended (409 otherwise); fills the pools' and stage's missing
    `started_at` / `completed_at` from the bouts and ends the stage, starting its
    event if it hadn't. An ended stage
    returns 200 unchanged, so a retry is safe.
- Pool routes: CRUD (`POST` creates a batch of pools with their bouts, §11.2, and
  a duplicate `number` in the stage is a 409; `PATCH` changes the referee, number,
  strip and start time, and the pool's upcoming bouts follow (§11.1); delete is a
  409 when the pool has bouts), plus:
  - `POST /pools/{id}/start`: needs an assigned referee and an `active` stage;
    writes `started_at`. Starting the pool's first bout writes it too.
  - `POST /pools/{id}/end`: needs every bout in the pool ended; writes
    `completed_at`. Ending the pool's last bout writes it too. The stage never
    ends by itself.
- Pool sheet routes (§11.3): `GET /pool-sheets` (by `event_id`, `ids` or both,
  paginated, filterable and sortable, §11.3) and `GET /pool-sheets/{id}`, read-only and public.
- `poolstage.GenerateSeed` already implements pool seeding (§11.2), with tests, but
  no route calls it.

### 2.7 Direct elimination stage

**Status:** Completed (stage status only). The bracket is chapter 12.

The direct-elimination (DE) stage is an event's knockout round. Today it is only
a status; there are no bracket rows.

`direct_eliminations`: `event_id` (unique, so one per event; no foreign key yet,
§8.2), `status`, `started_at`, `completed_at`. `POST` is idempotent per event: 201
with the new one, 200 with the event's existing one whatever its status. `PATCH`
to an event that already has one is a 409. CRUD plus
`POST /direct-eliminations/{id}/start` (`upcoming → active`) and `/complete`
(`active → ended`). Only `event_id` is editable, and not once ended.

### 2.8 Bouts

**Status:** Completed. Stored results and server rules are chapter 9.

A bout is one match between two competitors, to a number of touches, optionally
timed, on a strip.

`bouts`: `tournament_id`, `pool_id?`, `slot?` (§11.1), `referee_id?`,
`competitor_1_id`, `competitor_2_id` (must differ), `points_to_win` (> 0),
`time_limit_seconds?`, `location?` (strip, max 200 chars), `group_number`,
`start_time`, `status` (`upcoming` | `active` | `ended`), `started_at`,
`completed_at`, `clock_elapsed_ms` (≥ 0, default 0; how much of the time the
referee's clock has run, §15), `clock_recorded_at` (when the referee's screen read
that time), `referee_mode` (`timed` | `untimed` | `result`, null until chosen; the
referee's one-time choice of how to referee the bout, §5.1), `advantage_competitor_id?` (one of the two competitors) and `overtime_started_at?` (set together, once overtime starts; every bout response carries both). Every bout response also carries `direct_elimination_id` (null outside the DE, §12).

| Method | Path | Rules |
| --- | --- | --- |
| POST | `/bouts` | tournament must be active; the pool must belong to the same tournament; a pool bout copies the pool's referee, strip and number and takes its next `slot`, under the pool stage lock (§11.2), until pool create makes pool bouts |
| GET | `/bouts?tournament_id&pool_id&status&ids` | newest first |
| GET | `/bouts/{id}` | |
| GET | `/competitors/{id}/bouts` | public; one fencer's pool and tableau bouts from their side: pool id and number, or round size, opponent, and their score then the opponent's (null until the bout starts). Pool bouts first by pool and slot, then tableau bouts from the first round to the final; unpaginated; 404 for an unknown competitor |
| PATCH | `/bouts/{id}` | admin only; only while `upcoming`; `pool_id` can't change; `referee_id: ""` unassigns the referee |
| POST | `/bouts/{id}/claim` | sets `referee_id` to the caller; needs the referee role (an admin passes); only while `upcoming` and unassigned or already the caller's, 409 otherwise |
| POST | `/bouts/{id}/start` | tournament active, referee assigned, `upcoming → active`. A pool's first bout also starts the pool and, if upcoming, its stage (§11.4) |
| POST | `/bouts/{id}/end` | `active → ended`. Ending a pool's last open bout writes the pool's `completed_at` (§11.4) |
| POST | `/bouts/{id}/result` | `{competitor_1_score, competitor_2_score}`, for a bout fenced off the app. The assigned referee; an `upcoming` or `active` bout with no live scores and no overtime (409 otherwise). Scores run from 0 to `points_to_win` and can't tie (400). In one transaction it ends the bout (setting `started_at` if unset, and `completed_at`) and stores each side's score as one touch row, skipping a 0. For a pool bout it also does what start and end do to the pool and stage (§11.4). Registered by the scoring feature |
| POST | `/bouts/{id}/overtime` | no body; the assigned referee (403 otherwise); returns the bout. Starts overtime, the priority minute, and draws at random which fencer has advantage, once. 409 unless the bout is `active` (`overtime can only start while the bout is active`), for a bout entered as a final score, for a score that isn't tied, and for a timed bout whose clock hasn't reached its limit (`overtime starts once the bout's time has run out`; a null `referee_mode` counts as untimed). Idempotent: a repeat returns the same advantage, whatever the bout's status now. The tie check and the write happen under the bout row lock, which waits for in-flight scoring writes. It resets `clock_elapsed_ms` to 0 and `clock_recorded_at` to null. Registered by the scoring feature |
| PUT | `/bouts/{id}/referee-mode` | `{referee_mode}`; the assigned referee, while `upcoming` or `active`. Made once: repeating the same mode succeeds, a different one once set is a 409, as is any choice on an ended bout |
| PUT | `/bouts/{id}/clock` | `{elapsed_ms, recorded_at}`; the assigned referee, only while `active` (409 otherwise); 400 if negative or past the limit: `time_limit_seconds`, 60 s once overtime has started, 540 s for a DE bout with no time limit, 180 s for any other. The time may go down (the referee winds the clock back). The latest `recorded_at` wins: a save recorded at or before the stored one is ignored and returns the bout unchanged, so delayed and repeated saves are safe |
| DELETE | `/bouts/{id}` | only while `upcoming` or `ended`; never a tableau bout (409 `a tableau bout can't be deleted`); narrowed further in §8.3 |

### 2.9 Scoring

**Status:** Completed. The server refuses writes on non-active bouts; the rest of
the server-side rules are §9.1.

A scoring row is one touch, one yellow or red card (chapter 16), or half of an épée double touch (§14.2), in a bout. A
row is never deleted: undo marks it revoked, so the full history of a bout
survives.

`scorings`: `id` (bigserial, so rows sort by insert order), `bout_id`, `kind`
(`touch` | `yellow` | `red` | `yellow_red` | `double`, default `touch`), `competitor_id` (who the points go
to), `carded_competitor_id` (who got the card; null exactly for a touch),
`points` (≥ 1 for a touch, 1 for a red or `yellow_red` card, 0 for a yellow card, 1 for each row of a double touch), `pair_id`, `created_by`,
`revoked_at`, `revoked_by`. `pair_id` (uuid, nullable, unique with `competitor_id`) links the two rows of a double touch and is null for every other kind; every scoring response includes it. A row's points always go to `competitor_id`, so every
score sum (pools, tableau, results) adds up `points` by `competitor_id` and never
looks at `kind`.

| Method | Path | |
| --- | --- | --- |
| POST | `/scoring` | award a touch (`competitor_id`, `points`), or give a card (`kind`, `carded_competitor_id`, one of the bout's two fencers, 400 otherwise). For a card the server sets `competitor_id` and `points`: a yellow is 0 to the carded fencer, a red 1 to their opponent. A yellow for a fencer who already has a live card in the bout is stored as `yellow_red` and counts as a red. `points` sent with a card is ignored. `double` isn't accepted here. 409 unless the bout is `active` |
| POST | `/scoring/double-touch` | épée only: one point to each fencer (`bout_id`, `created_by`). Stores two `double` rows sharing `pair_id` and `created_at`, and returns both as `{data, total, limit, offset}` (201). Only the bout's assigned referee (403 otherwise). 409 unless the bout is `active`. 400 `a double touch is only allowed in épée` for foil, sabre or a bout with no event weapon. 409 `a double touch at N-N is annulled: both fencers can't win` when the fencers are tied one touch from `points_to_win`. A double that brings one fencer to `points_to_win` (4–3 to 5–4) decides the bout like a winning touch. 409 `no double touches in overtime` once overtime has started |
| GET | `/scoring/{id}` | |
| PATCH | `/scoring/{id}` | change a touch's points or competitor; 409 if revoked, a card, or the bout isn't `active`; 409 `a double touch can't be edited; undo it and record it again` for a double; 409 `touches from before overtime can't be changed` for a row from before overtime |
| POST | `/scoring/{id}/revoke` | undo; 409 if already revoked (race-safe) or the bout isn't `active`; 409 `touches from before overtime can't be changed` for a row from before overtime started. Revoking either row of a double revokes both |
| GET | `/scoring/match/{bout_id}?include_revoked` | live touches, paginated |
| GET | `/scoring/match/{bout_id}/history` | every touch, newest first, with running `competitor_1_score` / `competitor_2_score`; revoked touches are listed but not counted; a double is one entry (`kind` double, competitor 1's row id, both running scores +1); once overtime has started, one entry `kind` `overtime` (id 0, `competitor_id` the advantage fencer, no card, 0 points, `created_at` the overtime start, the tied totals then) sits in time order; never paginated. Public like the other reads, visibility-checked and cached 15 s (§14.3): spectators read it too, for the score history on the pool page, the Tableau tab and pinned bouts |

### 2.10 Users

**Status:** Completed.

A user is a person with an account: an organizer or a referee. Spectators and
fencers don't need one.

- `users`: `id`, `email` (unique, lowercased, validated with `net/mail`),
  `password` (bcrypt, at most 72 bytes, never returned), `first_name`, `last_name`.
- `GET /users?q=` (fuzzy full-name search, also an email prefix) and `GET /users/{id}` require a login.
- `PATCH /users/{id}`, `DELETE /users/{id}` and `GET /users/{id}/tournaments` require
  a login and only work on the caller's own ID; another user's ID is a 403 ("you can
  only access your own account"), checked before any lookup so it doesn't reveal
  whether the ID exists. There is no global admin.
- `PATCH /users/{id}` changes names only.
- `DELETE /users/{id}` is a 409 if the user created a tournament, referees a bout
  or pool, or created or revoked a score; memberships cascade.
- `GET /users/{id}/tournaments` lists the tournaments the user is staff on.

---

## 3. Accounts

**Status:** Completed. Role enforcement is chapter 7.

**What it is:** organizers and referees sign up and log in. Everything that
changes data requires a login, and the pages that change data are behind a login
gate. Reading stays public.

### 3.1 Roles

**Status:** Completed (stored). Enforced in §7.2.

| Role | Scope | Can |
| --- | --- | --- |
| Spectator / fencer | public, no account needed | browse tournaments, events, pools, tableau, results, live scores |
| Account holder | global | create tournaments, be added as staff |
| Tournament **admin** | one tournament | edit it, run its lifecycle, manage events, competitors, staff, pools, brackets; referee a bout only when assigned to it |
| Tournament **referee** | one tournament | start, score and end bouts they are assigned to |

Roles are per tournament. There is no global superuser, and a user can hold
different roles in different tournaments.

### 3.2 Login

**Status:** Completed.

- `POST /api/v1/auth/signup` (409 on duplicate email) and `POST /auth/login` both
  return `{token, user}`. The token is an HS256 JWT carrying the user ID, valid
  24 hours, with no refresh or revocation.
- Signup requires a password of at least 8 characters with a letter and a
  number, at most 72 bytes; anything else is a 400 (422 when under 8). Login
  doesn't apply the rule, so older accounts with shorter passwords still sign in.
- A failed login is a generic 401. Unknown emails still run a bcrypt comparison,
  so response time doesn't reveal which emails exist.
- The auth middleware makes reads public and every other method require
  `Authorization: Bearer <token>`. An operation can override this; `GET /users`
  and `GET /users/{id}` require a token, as do `PATCH` and `DELETE /users/{id}` and
  `GET /users/{id}/tournaments` (own ID only, §2.10). Handlers read the verified ID with
  `session.UserIDFrom`.
- The middleware also checks the token's user still exists, so a deleted account's
  token stops working at once: a 401 where a token is required, anonymous on a
  public read. A failed lookup is a 500, never a 401, so a database outage doesn't
  sign anyone out.
- Failed signup and login attempts are rate-limited (§7.4): past the limit, a 429
  with `Retry-After`.
- `GET /api/v1/auth/me` requires a token and returns the caller.
- `JWT_SECRET` must be at least 32 bytes. A built-in dev secret is allowed only
  when `APP_ENVIRONMENT=dev`.

### 3.3 Session in the frontend

**Status:** Completed.

- **`/login`** and **`/signup`** each link to the other. Sign-up also asks for
  first and last name, which the backend requires, and shows the password rule
  under the password field, refusing one that breaks it before calling the
  backend. Failures show an error. On
  success it returns to `?next=` (validated so it can only point inside the
  site), else `/admin/tournaments`.
- **Log out:** on `/admin` pages a logout button at the global nav's top right, or
  Logout in its menu, asks for confirmation, then clears the session and goes to
  `/login`.
- The `login` and `signup` Server Actions call the backend and store the token in
  an httpOnly, `sameSite=lax` cookie (`boutline_session`) with the token's
  lifetime, so page scripts never see it.
- `src/proxy.ts` moves the cookie into the `Authorization` header on `/api/*`. It
  redirects `/admin/*` and `/…/referee` to `/login?next=…` when there is no cookie.
  On a GET to those pages it also checks the cookie with `/auth/me`; a 401 deletes
  the cookie and redirects the same way. Any other failure lets the page load.
- **Automatic logout:** on `/admin/*` and the referee screen, a 401 from any
  `/api` call, or from `/auth/me` when the tab regains focus, signs out once and
  goes to `/login?next=…`. Drafts stay; another account signing in next clears
  them. Only a 401 counts, so an unreachable backend never signs anyone out.
- A server component that calls the backend itself (the dashboard's role lookup)
  sends the cookie's token as `Authorization: Bearer`, the same as the `/api` proxy.

---

## 4. Browsing tournaments

**Status:** Partial. The tournament screens and the event's Pools (§11.6), Tableau
(§12.5) and Results (§13.3) tabs use the real API. The bout page runs on
placeholder data.

**What it is:** the public face of Boutline. Anyone can find a tournament by name
or date, open a private one by its code, and look through its events, fencers and
clubs, all without an account. It is mobile-first, since most people will use it
from the venue floor.

### 4.1 Global navigation and home

**Status:** Completed.

- **Global nav** (every page): the BOUTLINE brand and a menu with Admin Login,
  Search Tournaments, Find Private Tournament, and Settings. While signed in, on any
  page, the menu holds Create Tournament, Manage Tournaments, Search Tournaments, Find
  Private Tournament, Admin Settings (`/settings` until an admin page exists) and
  Logout instead. The brand leads to `/tournaments`, or to `/admin/tournaments` while
  signed in; the landing page is
  reached by its URL or the 404 link.
- **`/settings`**: Profile, Accessibility and Language, Privacy Policy and Help.
  None has a page yet, so the rows are labels only.
- **Tabs:** the tournament page, the event page and the admin tournament dashboard
  (§4.6) are split into tabs, each with its own URL. Switching tabs replaces the
  history entry, so the browser's Back button leaves the page rather than stepping
  back through tabs. The exception is the active tab clicked from a page nested
  under it (an event's Events tab), which adds an entry.
- **Nested pages** (a pool, an event fencer, a bout, the referee screen, an admin
  event) keep their level's tabs, and lead back with a button labelled with where
  it goes.
- **Find Private Tournament:** a dialog that takes the six-character code, looks it
  up with `GET /tournaments/code/{code}`, and opens the tournament. The tournament
  stays open to that browser until it closes (§7.3).
- **`/`**: the landing page, with two calls to action: Find a tournament
  (`/tournaments`) and Run your tournament (`/admin`). Its ongoing events and
  sample pool are placeholder data.
- **404:** unmatched URLs and `notFound()` calls show "Page not found" and a link
  back to `/`.

### 4.2 Tournament search (`/tournaments`)

**Status:** Partial.

- A list of the tournaments the viewer can see (§7.3): every public one, plus any
  private one they're staff on or unlocked with its code. Each shows a status
  (Upcoming / Active / Ended); the list has empty states and infinite scroll: 36 at
  first, then 36 more as the end scrolls into view.
- **Search:** by name (`?q=`). It works without JavaScript.
- **Dates:** a strip of days and a calendar pick one day (`?date=`), filtering by
  `start_time`. A picked day lists only tournaments starting that day, grouped by
  start time in the viewer's time zone. With no day picked, the list shows
  tournaments on every date, ungrouped. The caption under the heading names the
  picked day, or says the list covers all dates, and a picked day shows as a
  removable Date filter.
- **Filters:** Status, Club, State and Location, each removable on its own once
  applied. Club suggests names from `GET /clubs` and sets `?club=`, or takes typed
  text; State suggests from a fixed list of USPS states and sets `?state=` to the
  code. Location is one radius control with two interchangeable origins: pick a
  place from the search box (§2.2a), or tap "Use my location" for the device's own
  position. With an origin set, a slider sets the radius in miles (`?radius_mi=`,
  10–500, default 50) around it (`?near=`); with no origin the slider is disabled.
  A searched place also sets `?near_label=`, display-only text so a shared link's
  chip reads "Within 50 mi of Boston, MA" instead of bare coordinates; an absent
  label means "Within 50 mi of me" instead.
  Refusing geolocation explains itself in place rather than in a toast, and leaves
  the rest of the sheet usable.
- A "Create tournament" card links to the creation form when the viewer is signed
  in.
- Each card shows the tournament's city and state, as picked from the
  location search (§2.2a).

### 4.3 Tournament page (`/tournaments/[id]`)

**Status:** Completed, with fields filled in by §10.1.

Tabs: Overview · Fencers · Clubs · Events, under the tournament's name and a link
back to `/tournaments`. An unknown ID is a 404.

- **Overview:** the date range (from its events, else `start_time`), the location
  (venue, city, state), the organizer, then the Ongoing, Upcoming and Completed
  events with their start times. Missing values show as "TBC" placeholders, and the
  organizer contact always does, since none is stored.
- **Fencers:** a searchable, infinitely scrolling list of the tournament's fencers from
  `GET /competitors?tournament_id=&q&team&weapon&ageCategory&rating&gender`,
  filterable by Club, Weapon, Age Category, Rating and Gender. Each row shows the
  fencer's name, club, country and rating with a pin. Tapping a row opens the
  fencer dialog instead of a page: their name, club and country over the events
  they're entered in, each with its start day and time and status, linking to the
  event's Pools tab filtered to the fencer (`?fencer=`, §11.6). The dialog loads
  on open, behind a skeleton, from `GET /competitors/{id}/events` (§2.4).
  Weapon and Age Category filter on the owning event, since competitors don't have
  those fields.
- **Clubs:** a searchable, infinitely scrolling list of clubs from `GET /tournaments/{id}/teams`;
  each opens its club page, as does picking a club from a search's suggestions.
  Clubs store no location yet, and the clubs API only searches by name, so the tab
  has no filters.
- **Club page** (`/tournaments/{id}/clubs/{name}`): the club's name and fencer count
  over its fencers from `GET /competitors?tournament_id=&team=&exactTeam=true`,
  searchable and filterable like the Fencers tab except by Club, with the same rows
  and fencer dialog. A name with no
  fencers in the tournament is a 404.
- **Events:** the tournament's events on a chosen day, grouped by start time, each
  with its competitor count. Searchable, and filterable by weapon, age category,
  gender, status and type. The day comes only from the day strip and calendar,
  which offer only days that have events after filtering; the calendar disables
  every other day. The strip shows four days at a time; with four or fewer event
  days it drops its arrows and the calendar button. A `?date=` without events opens on the first event day from
  today on instead, or the last one once they're all past.
- Fencer and club rows have a pin button that does nothing until pinning lands
  (§6.3).

### 4.4 Event page (`/tournaments/[id]/events/[eventId]`)

**Status:** Partial.

Tabs: Pools · Tableau · Fencers · Results (routes `pooling`, `tableau`, `fencers`,
`results`). Results appears only once the event's tableau has started (its direct
elimination is `active` or `ended`); before that the tab is hidden and `/results` is
a 404. The bare event URL opens on the ongoing stage: Results once the event has
ended (Tableau if the tableau never began), else Tableau once the pool stage has ended or
the event has a direct elimination, else Pools. These replace the tournament's tabs rather
than stacking under them, under the event's name and a link back to the
tournament. An event not in the tournament is a 404.

- **Fencers** (Completed): the event's own competitors (§8.4), searchable by name
  and filterable by Club, Rating and Gender. Weapon and Age Category are uniform
  across an event, so they aren't filters here. Everyone, admins included, gets the
  Fencers tab's rows (§4.3); check-in lives on the dashboard (§10.5). A row opens a
  bout dialog, loaded on open behind a skeleton: the fencer's active bout, else their next upcoming one
  (`GET /competitors/{id}/bouts`), with the event name, the bout's status, its pool
  number (or tableau round) and strip (`GET /bouts/{id}`), and a "Go to bout" link
  to the pool page with that bout selected (`?bout=`), or to the Tableau tab with the
  fencer's name in its search (`?q=`), which jumps to their latest round. A
  fencer with no bouts left shows "No upcoming bouts".
- **Pools** (Partial): see §11.6.
- **Tableau** (Completed): see §12.5.
- **Results** (Completed): see §13.3.
- **Bout page** (`…/bout/[boutId]`, Placeholder): the two scores and a touch log,
  from fixture data.

### 4.5 Admin home (`/admin/tournaments`)

**Status:** Partial.

Where login and signup land by default, behind the login gate. A "Create a new
tournament" card links to the creation form (§10.6), then the tournaments the
caller created or is staff in (`GET /tournaments?mine=true`, which matches
`created_by` or any `tournament_users` row, admin or referee; the `created_by`
match keeps tournaments made before creators got an admin row), loaded 20 more at
a time as the list scrolls, and filterable by status (All / Completed / In Progress / Scheduled, `?status=`). Each
card shows the created date and the caller's role, from the list's `role` field,
and opens the tournament's dashboard (§4.6); public `/tournaments` cards still open
the public page. Organizers see `pending` as "Scheduled"; public screens keep
"Upcoming". `/admin` redirects here until the console (§10.7) exists.

### 4.6 Tournament dashboard (`/admin/tournaments/[id]`)

**Status:** Partial.

The staff page for one tournament, visible to its admins and referees. The page
asks `GET /tournaments/{id}/role` (§2.3); anyone without a role gets a 404.
Referees see the same tabs read-only: the controls that change the tournament
are hidden, and the backend refuses those writes anyway. Signed-out visitors are
redirected to login by the proxy (§3.3).

The header shows the tournament's name, status (Completed, In Progress or
Scheduled), date range (as on the Overview in §4.3), location, and, for a private
tournament only, the join code with a button that copies it so staff can share it.
Admins also get a Start Tournament button while it is Scheduled and a Complete
Tournament button while it is In Progress (`POST /tournaments/{id}/start` and
`/complete`, §2.2). Each opens a confirmation, and the status updates on success.
Complete's confirmation warns how many bouts are still being fenced or haven't
started, but doesn't block completing.
Start stays disabled until the tournament has an event. Referees see neither, and
nothing shows once it is Completed.

Tabs: Events · Fencers · Referees · Settings. The bare dashboard URL redirects to Events.

- **Referees:** a searchable, infinitely scrolling roster of the tournament's referees, from
  `GET /tournaments/{id}/users?role=referee`, one card per referee showing their
  status (Available, Scheduled or Occupied) and their current or next bout: event,
  pool or round, strip, time and both fencers with the live score. A filter sheet
  narrows it by Status, Event, Pool and Bout; applied filters stay in the URL and
  show as chips. Out of scope: managing PII. Emails are personally
  identifiable, so the admin-only Email filter and its autofill stay behind
  `PII_EMAIL_SEARCH_ENABLED` in the Referees page, off until PII handling is
  decided. The page loads the pools once
  (one `/pool-sheets?event_id=` request per event) for the filters and for Add
  Referees. Admins can add a referee, found by name or email and optionally
  placed on a pool or bout, assign, reassign or unassign a referee (§10.3), and,
  in Edit Mode, remove one after a confirmation.
- **Fencers:** a searchable, infinitely scrolling list of the tournament's fencers,
  filtered by a sheet (Club, Rating, Gender, Birth date, Division, Check in) with
  the applied filters shown as chips. Inside the "Check in:" card ("N/M checked in",
  §10.5), each fencer shows name, rating, club and Present or Absent. Admins get
  Add Fencers: enter one fencer by hand with an Event picker, or upload a CSV and
  review it before it's saved (§10.4). Edit Mode adds a checkbox to each row and a
  bottom selection bar that marks the selected fencers Present or Absent, or
  removes them after a confirmation, each in a single batch request (§2.5);
  fencers who have fenced a bout can't be removed, and the toast names the
  fencers that failed.
- **Events:** every event in the tournament in schedule order, searchable by name
  and filtered with the public Events tab's sheet (§4.3) plus its date. Each card
  shows the start time, competitor count and status, and links to the event dashboard
  below, or to the public results once the event has ended. Admins get Edit Mode,
  where each card offers delete after a confirmation; only upcoming events can be
  deleted (§2.4). Until the tournament ends, admins also get Add Events, which
  opens a page with the creation form's event fields (§10.6) and creates the event
  (`POST /events`) on submit.
- **Settings:** the tournament's name, location, venue, sanctioning authority, and
  start date and time. An admin can edit them until the tournament ends
  (`PATCH /tournaments/{id}`, §2.2); a blank location or venue, or an authority of
  None, clears it. Like the
  creation form (§10.6), the date and time are the admin's local time. Issue: #352.
- **Event dashboard** (`/admin/tournaments/[id]/events/[eventId]`): nested under
  Events, it replaces the tournament's tabs with its own. The header shows the
  event's name, status, start time and competitor count. Tabs are Pools · Tableau ·
  Fencers · Results · Settings, mirroring the public event; the bare dashboard URL opens on
  the ongoing stage like the public event does (Results once the event has ended, else
  Tableau once the pool stage has ended or a direct elimination exists, else Pools):
  - Edit mode on every tab is a toggle. Only tournament admins see the Add and
    Edit controls; referees see the tabs read-only.
  - **Pools** (`/pools`): the event's pools as cards (number, strip,
    status, fencers), each opening its pool page. Admins always see Add Pools and
    Edit Mode, plus Generate Pools while the event has no pools, and can:
    - Add a pool, while the tournament is active and the event has no pool stage
      or it is upcoming (otherwise Add Pools is disabled with the reason): number,
      strip and 4–10 fencers picked from the event's checked-in fencers not already
      in another pool. Adding the first pool of an event with no pool stage creates
      the stage (max 10 fencers per pool).
    - Generate pools, under the same conditions as Add Pools and only while the
      event has no pools: Generate Pools opens a sheet that creates the pool stage
      if there is none, proposes pools from the event's checked-in fencers (§11.2)
      and lists each pool's fencers in seed order with rating and club. It shows
      how many of the event's fencers are checked in, and with fewer than 4 it asks
      for check-ins instead of proposing. Create N
      pools saves them all in one request. Still to do: adjusting the proposal in
      the sheet before it's created.
    - Edit a pool's number, strip and fencers. Changing the fencers re-seats the
      pool and regenerates its bouts, and is allowed only before the pool starts.
      Status is shown, not edited; it changes by starting and ending.
    - Delete a pool that hasn't started, after a confirmation. This removes its
      bouts (`DELETE /pools/{id}`); a started pool can't be deleted.

    Above the pools, admins get the stage's next step first: End pool stage while
    the stage is active, then, once it has ended and until the tableau is drawn,
    Advance to DE, which opens the draw (Advance % and Generate Tableau) in a
    modal. Below it: the pool stage's status and the pools.

  - **Tableau** (`/tableau`): until the pool stage ends, a note that the tableau opens
    once it does. After that, admins get Advance to DE (until the tableau is drawn)
    above the direct elimination: its status and, once the tableau is drawn, its bouts by
    round, as on the public Tableau tab; a bout that hasn't ended starts refereeing (Start
    Match or Continue Match, §5.1) and an ended one shows its score. Issue: #483.

    A second view (`?view=results`) shows the public Pool Results (§11.6). Admins
    get Confirm Pool Results, enabled once every bout in every pool has ended. It
    confirms the pool stage (§2.6). A confirmation then offers to draw the tableau with an Advance %, creating the
    event's direct elimination first if it has none. Drawing sends the admin to
    the dashboard's Tableau tab, to see the drawn bouts, rather than
    to the public Tableau tab. Until the tableau is drawn, Advance
    to DE also sits under the search, above a note that the results are
    confirmed. Every Advance % field previews how many fencers advance, using the
    draw's cut (§12.2): the quota rounds up and fencers tied at the cut line all
    advance. Under it, suggested percentages for bracket sizes 4, 8, 16, 32 and 64
    (those no larger than the field) fill the field with the largest whole percent
    whose quota fits that size: exactly up to 100 fencers, leaving byes past that.
    There is no edit mode here, and an ended
    bout can't be corrected yet (§9.4).
  - **Pool page** (`/admin/tournaments/[id]/events/[eventId]/pools/[poolId]`):
    nested under Pools, it keeps the event's tabs and has a back button in place
    of the header. It lists the pool's bouts (bout n of total, fencers, scores,
    status), searchable by fencer and filterable by status. Each bout starts refereeing
    (Start Match or Continue Match, §5.1) or, once ended, opens an audit log of
    its touches from the scoring history. In edit mode admins can change an
    upcoming bout's two fencers, or delete a bout that isn't active, after a
    confirmation.
  - **Fencers:** the event's fencers, searchable by name and filterable by check-in
    status (present or absent), club, rating, gender, birth date and division. Admins can add a fencer (first
    and last name, gender, birth date and division required, as the API needs
    them; club and rating optional, rating defaults to U), or upload a
    registration CSV, reviewed before it's saved (§10.4). In edit mode they can
    edit a fencer's name, check-in status (present or absent), club, rating, gender,
    birth date and division, or delete a fencer after a confirmation
    (`DELETE /competitors/{id}`); one who has fenced a bout can't be deleted.
  - **Results:** the event's final placings from `GET /events/{id}/results`
    (place, name, club, rating), shown once a stage has ended; each row opens the
    fencer's page. Placings are computed from the bouts and can't be changed by
    hand. Ratings show with their year
    (e.g. A26) once results include it (waiting on backend).
  - **Settings:** the event's type, date and time, weapon, gender, age category,
    format and rating level. An admin can edit them while the event is `upcoming`
    (`PATCH /events/{id}`, §2.4), and setting type or age category back to None
    clears it. Format is read-only, and a started event's settings are read-only.
    The same form sets the max fencers per pool (4 to 10, default 10), which Generate
    Pools seeds to (§11.2). It saves to the event's pool stage
    (`PATCH /pool-stages/{id}`), or creates the stage at that size
    (`POST /pool-stages`) if the event has none yet, and locks once the pool stage
    starts. Referees see the same values as a read-only summary.

---

## 5. Live scoring

**Status:** Completed, with a temporary bypass that §7.1 removes.

**What it is:** the referee's phone screen for running one bout. The referee
starts the bout, taps a large button for each touch, and can undo the last one.
When a fencer reaches the winning score, the screen shows the result and the
referee ends the bout. It is the only screen where people write data under time pressure,
so it is built to survive double taps, slow networks and failed requests.

### 5.1 Referee screen (`…/bout/[boutId]/referee`)

**Status:** Completed.

Refereeing starts only from the admin dashboard, which any of the tournament's staff
can open: a pool's bouts on its pool page and the tableau's bouts in the Pools tab's
direct elimination (§4.6). The spectator Pools tab and bout page don't link here. The screen's
back button leads to the bout's pool on the admin dashboard, or to the admin event's
Pools tab for a bout outside the pool stage.

**Choosing how to referee.** On either, a bout's Start Match (or
Continue Match) reads the bout first. If its referee has already
chosen, it goes straight there: the referee screen for a timed or untimed bout,
the final-score form for a result. Otherwise it opens a dialog with three options:

- **Referee with the clock** (`timed`): the screen with the bout clock (§15).
- **Referee without the clock** (`untimed`): the screen without it, for a referee
  keeping time elsewhere.
- **Enter the final score** (`result`): a form in the dialog for a bout that has
  already been fenced. Save result calls `POST /bouts/{id}/result`, closes and
  refreshes the page. The server's refusal (a tie, a score past the target,
  touches already recorded) shows in the form. Cancel closes it; the next "Referee
  bout" reopens the form.

The choice is made once. The first tap on an option arms it ("Tap again to
confirm. This can't be changed."), and a second tap on the same option confirms.
Tapping another option moves the confirmation to it. Confirming claims an upcoming
bout, saves the mode with `PUT /bouts/{id}/referee-mode`, then opens the choice.
The referee screen reads the mode from the bout, so every reload and phone opens it
the same way. A bout with no mode (opened directly, or from before modes were
saved) shows the clock only if its clock has run.

| Phase | When | Referee sees |
| --- | --- | --- |
| `not-started` | bout `upcoming` | "Start match" (claims the bout for the signed-in referee if none is assigned) |
| `scoring` | active, no winner | a large "Touch {name}" button per fencer with Yellow and Red card buttons under it, Undo, End bout (see Ending, §5.2). Double touch (épée only). Start overtime when the score is tied (§5.2). In overtime, an "Overtime" banner naming who has advantage and an "Advantage" tag on that fencer's score panel |
| `decided` | a side reached `points_to_win` | "{winner} wins A–B", End bout, Undo |
| `over` | bout `ended` | the winner banner (the side ahead, or the fencer with advantage for a tie); no controls |

### 5.2 Scoring rules

**Status:** Completed (in the client). The server takes them over in chapter 9.

- The score is the sum of a fencer's live (unrevoked) touches. The winner is the
  first side to reach `points_to_win`.
- **One action in flight.** Touch, undo, start and end go through a single queue
  that refuses new input while a request is pending. Touches show immediately as
  "Saving…" rows (optimistic) and settle when the server replies.
- **Undo** revokes the most recent live touch or card, whichever fencer it
  belongs to.
  Available in `scoring` and `decided`, so a mistaken winning touch can be taken
  back before the bout ends.
- **Double touch.** In an épée bout (the weapon comes from the event in the screen's URL) a full-width "Double touch" button sits between the score panels and Undo while scoring. It goes through the queue like other actions and stops the clock. At a tie one touch from `points_to_win` it is disabled with "Annulled at 4 - 4: both fencers can't win." under it. One Undo takes back both points, score history shows one "Double touch" row, and the admin audit log labels it "Double touch".
- **Ending.** Reaching `points_to_win` closes scoring but doesn't end the bout:
  the referee taps End bout. Ending can't be undone, so a popup asks "End bout?"
  with who wins ("{winner} wins A - B. Ending can't be undone."). End bout there
  stops the clock and calls `POST /bouts/{id}/end`; Keep fencing closes it. A failed
  end shows the error and leaves End bout to try again.
- **Ending at time.** Short of `points_to_win`, End bout is there too: without the
  clock it's available any time, since the referee keeps time elsewhere; with the
  clock, only once it reads 0:00. It's never available while tied (a tie goes to
  overtime: "A tied bout can't end. Start overtime."). It confirms the same way,
  naming the side ahead, who wins.
- **Overtime.** At a tied score the referee can start overtime: untimed, at any tied moment while scoring; timed, once the clock reads 0:00. A popup asks "Start overtime?" ("Tied {a} - {a}. Advantage is drawn at random, and overtime can't be undone.") and the server draws who has advantage (§2.8). The clock resets to 1:00. The first touch or red card decides. End bout at 0:00 (timed) or any time (untimed) with no overtime score gives the win to the advantage fencer; its confirmation reads "{ADV} wins on priority, {a} - {a}.". Overtime can't be undone.
- **In overtime.** No double touches: the button is disabled with "No double touches in overtime: the next touch decides the bout." Touches from before overtime can't be undone, so Undo only takes back overtime touches, and undoing the winning overtime touch returns to overtime.
- **Recovery.** Any failed request shows an error, then reloads the bout, touches
  and history from the server, which wins.
- **History.** A newest-first log of time, "Touch {name}", running score
  (fencer 1 – fencer 2), with revoked touches kept and labelled "Revoked".
- Start claims an unassigned bout via `POST /bouts/{id}/claim`, then starts it.

### 5.3 Temporary bypass

**Status:** Partial. Open until §7.1 and §7.2.

The fixed fallback scorer (the seeded Alex Morgan) is gone: scoring uses the bout's
referee. An active bout with no referee can't be scored, and the screen says "Assign
a referee to this bout before scoring."; pressing Start still claims an unassigned
bout. The screen only checks that the bout has a referee, not that the viewer is it,
and the server still takes the scorer from the request body (§7.1), so **any
logged-in user can score any bout.**

---

## 6. Pinning

**Status:** Completed.

**What it is:** a spectator pins the fencers, clubs, pools, tableaus and bouts they
care about (their child, their clubmates, the pool on strip 4) and sees them together,
without creating an account.

### 6.1 Pinned state

**Status:** Completed.

Pins live in the browser's `sessionStorage` (`boutline:pinned`), never in the
database: pinned fencer ids, plus club, pool, tableau and bout pins that carry
their tournament (clubs their name, pools, tableaus and bouts their event id, pools
and bouts their id). Only ids are saved, so names are always current. Up to 100 of
each kind. Pins saved before this keep their fencers; their old pool and bout pins,
which carry no tournament, are dropped.

### 6.2 The pinned view

**Status:** Completed.

`/pinned` is "View Pins", with tabs All / Fencers / Clubs / Pools / Tableaus / Bouts
and a Back link. The tab row scrolls sideways when it doesn't fit. The tab is in the
URL (`?tab=fencers`, none for All), so it survives a reload and switching tabs keeps
the page's tournament and Back target. All lists Fencers, Clubs, Pools, Tableaus and
Bouts in that order.

- **Fencers:** each pinned fencer's card. Tapping it opens the Fencers tab's fencer
  dialog (§4.3), listing the events they're entered in.
- **Clubs:** rows linking to the club's fencer filter.
- **Pools:** full pool cards under their event's name, loaded live with
  `GET /pool-sheets?ids=` (§11.3), sorted by event then pool number.
- **Tableaus:** rows titled with their event's name, linking to the event's
  Tableau tab.
- **Bouts:** tableau bout cards (round and bout, both fencers, live scores) under
  their event's name, loaded live from each pinned event's
  `GET /events/{id}/tableau` (§12.5), sorted by event, then round, then bout number.
  A bout no longer in its tableau is left out. Tapping a bout card opens its matchup,
  status, round, strip and score history, as on the Tableau tab (§12.5).
- The Pools and Bouts tabs refresh every 10 s (§14.1).
- Event names come from one server-side `GET /events?tournament_id=` for the page's
  tournament.
- Every item's pin opens a confirmation, and only its Unpin button unpins the item
  (#432). Pins elsewhere still toggle in one tap.
- Every tournament page except the referee screen has a floating pin button
  linking to `/pinned?tournamentId=…&from=…`; Back returns to the page (path and
  query) the button was pressed on, or to the tournament if `from` is missing or not a
  same-site path.

Pins are stored for every tournament together, so the page shows only the pins of
the tournament in `?tournamentId=` (the floating button always passes it), or
every pin when it's opened without one.

### 6.3 Pin controls

**Status:** Completed.

A pin toggle sits on fencer rows (the tournament and event Fencers tabs), club
rows, pool cards and the pool page header, the tableau toolbar once the tableau is
drawn, and each bout in the tableau bracket (§12.5). Staff views don't offer pins:
the management dashboard's event Fencers tab (§4.6) has none. There is no separate pinned
section: pinned fencers, clubs and pools move to the top of the page of the list
they're on, alphabetically, and the rest keep the list's order (§11.6).

---

## 7. Identity and access

**Status:** Planned.

**What it is:** making the login mean something. Today any logged-in user can
change any tournament. After this step each action checks who is acting and what
role they hold, and private tournaments stay private.

**Done when:**
- No route takes the acting user from the request body.
- Every mutating route checks the caller's tournament role.
- A private tournament's data cannot be read without staff membership or its code.
- Login and the join-code lookup are rate-limited.

Pool generation (chapter 11) must not ship before this chapter: it would let any
logged-in user reseat another tournament's pools.

### 7.1 Actors from the session

**Status:** Partial. Issue: #184. The user routes are self-only (§2.10) and the
referee screen no longer uses a fallback scorer (§5.3); scoring's `created_by` and
`revoked_by` still come from the request body.

- Scoring's `created_by`, `revoked_by` and the acting referee come from
  `UserIDFrom`, not the request body. Today all three are client-supplied. A
  tournament's `created_by` already comes from the session (§7.2).
- `PATCH` and `DELETE /users/{id}` only for the caller's own ID (403 otherwise). Done.
- The referee screen drops its fallback scorer (§5.3), done, and restores its
  commented-out referee checks.

### 7.2 Role checks

**Status:** Built. Issue: #4. Tournaments created before their creator was made
an admin still need that row backfilled, which is its own ticket.

- **Built:** `tournamentuser.RequireRole(ctx, memberships, tournamentID, role)`
  runs on every mutating route and returns 403 unless the caller holds the role in
  that tournament. An admin passes a referee check. Bout claim, start and end and
  the scoring writes need `referee`. Every other write needs `admin`, except creating
  a tournament, which any signed-in user can do.
- **Built:** creating a tournament records the signed-in caller as its
  `created_by`, which the request body can't set, and writes them into
  `tournament_users` as `admin` in the same transaction. `tournament_users` alone
  decides who may act; `created_by` is read only to keep the creator an admin.
- **Built:** `tournamentuser.RequireAssignedReferee(ctx, memberships, tournamentID,
  refereeID)` guards bout start and end and every scoring write. The caller needs the `referee` role and
  must be the bout's `referee_id`: 403 otherwise, and 409 while the bout has no
  referee. An admin passes the role check but still referees only the bouts they
  are assigned to.
- **Built:** `claimBout` (`POST /bouts/{id}/claim`) uses `RequireRole(referee)` and
  takes `referee_id` from `session.UserIDFrom`, never from the body. "Unassigned or
  already the caller's" is part of the UPDATE's WHERE, so two racing referees can't
  both win. Setting `referee_id` through `PATCH /bouts/{id}` stays admin-only.
- **Built:** the creator stays an admin. Changing their role to `referee` or
  removing them is refused with 409. Every tournament's creator is made an admin
  on create, so no tournament can be left without an admin.

### 7.3 Visibility

**Status:** Completed. Issues: #46, #187.

Private tournaments keep casual events from being widely discovered; the join code
is a sharing link, not a strong secret.

- A read of tournament data succeeds only when the tournament is public, the
  caller holds a `tournament_users` row in it (any role), or the viewer unlocked
  it with its code. `tournamentuser.VisibleTournament` (a query scope) holds the
  rule in one place and scopes the list queries and the by-ID reads;
  `RequireVisible` covers the routes that carry only a tournament ID (its users
  and teams).
- A single resource in a hidden tournament is a 404, the same as one that doesn't
  exist. Lists and searches leave hidden tournaments out, totals included:
  `/tournaments` (`mine=true` too), `/countries`, `/events`, `/competitors` (so
  `?q=` searches only visible tournaments), `/clubs`, `/bouts`, `/pool-stages`,
  `/pools`, `/pool-sheets`, `/direct-eliminations` and `/users/{id}/tournaments`.
- Single reads covered: the tournament, its users and teams, a competitor with its
  bouts and events, a bout, scoring (by id, by match, and the cached history), an event and
  its tableau, results and pool-stage results, a pool stage, pool, pool sheet and
  direct elimination.
- Not covered: `/tournaments/{id}/role` (null for anyone off the staff), the user
  and auth routes, `/healthcheck`, and the athlete reads, which already
  show only public, ended tournaments.
- **Unlock cookies:** `GET /tournaments/code/{code}` sets a cookie only for a
  private tournament; a public lookup sets none. The cookie is one per code,
  `boutline_unlocked_code_{CODE}`, valued with the unlock time, so concurrent
  unlocks of different codes all land. Only the 20 newest count; each unlock
  expires every code past the newest 19, leaving at most 20. Unlocks racing in
  parallel can briefly leave a few extra until the next unlock, and reads ignore
  them. They are session cookies (`HttpOnly`, `SameSite=Lax`, `Path=/`, no
  expiry, `Secure` unless `APP_ENVIRONMENT=dev`), so an unlock lasts until the
  browser closes. A middleware reads every `Cookie` header on every request;
  malformed cookies are dropped.
- Server-rendered pages forward the visitor's session and cookies to the API, so
  staff and code holders see private tournaments there too.
- Writes are unchanged: a signed-in caller off the staff still gets 403 on a
  private tournament.

### 7.4 Rate limits

**Status:** Partial. Issue: #188. Login and signup are limited; the join-code lookup
is not.

Failed login and signup attempts are limited per email, in memory, with a fixed
one-minute window. The key is the lowercased, trimmed `email` in the body (the client
IP when there is none), because the frontend's server makes every call, so IPs are
shared. Only failed attempts (status 400 or above) count, and login and signup share
one budget per email. The limit is `APP_AUTH_RATE_LIMIT_PER_MINUTE` (default 10).
Past it the response is a 429 problem (`too many attempts; try again in a minute`)
with `Retry-After`. Counts live in the one backend process and reset on deploy;
Redis storage would need a new dependency.

Still planned: limiting `GET /tournaments/code/{code}`. There are about 887M join
codes, few enough to enumerate without a limit.

### 7.5 Credentials

**Status:** In progress. Issue: #176.

Signup enforces the stronger password rule (§3.2). Email and password change
(TODO in `user/types.go`) is still planned.

---

## 8. Schema corrections

**Status:** Partial. Status vocabulary is done; the rest is planned.

**What it is:** fixing the tables before the features that depend on them are
built. Nothing here is visible to users. Each item is a shape the next chapters
would otherwise have to work around.

**Done when:** every migration below has landed, so chapters 9–12 build on the
final shape of the tables.

### 8.1 Status vocabulary

**Status:** Completed. Issue: #86.

Every status now ends in `ended`. Migration `standardize_ended_status` renamed
the tournament and bout `end` state.

### 8.2 Event deletion and the DE foreign key

**Status:** Planned. Issue: #182.

- Deleting an upcoming event removes its pool stage, pools, their bouts and its DE
  in one transaction. Today the cascade stops at `bouts.pool_id`
  (`ON DELETE RESTRICT`), so deleting an upcoming event that already has pools fails
  with a 500.
- Add the FK `direct_eliminations.event_id → events`. Without it the DE row is left
  behind when its event is deleted.

### 8.3 Bout deletion

**Status:** Partial. Issue: #183. Tableau bouts are refused; pool and free-standing
bouts are not narrowed yet.

- A bout that belongs to a pool or a tableau is never deletable. Its parent creates
  and removes it, and deleting an ended one would rewrite pool results or strand
  the bracket.
- A free-standing bout is deletable only while `upcoming`.
- Deleting a bout that has touches returns a 500 today, because the scorings FK
  error isn't translated. It becomes a 409.

### 8.4 One competitor per event

**Status:** Partial. Every column below is built except `seed` and
`checked_in_at`. Issue: #77.

- A competitor row belongs to exactly one event (`event_id`, required). A person
  fencing foil and épée has two rows, one per event. Because ratings are per
  weapon (`B24` in foil, `U` in épée), each row carries its own rating, seed and
  check-in. There is no entries table.
- New columns: `event_id`, `gender`, `birthdate`, `primary_club` and
  `secondary_club` (both nullable), `division` (home state), `member_number`
  (optional, unique within an event; its authority comes from the tournament),
  `rating_year` (e.g. 24 in `C24`), `seed`, `checked_in_at` (built, §10.5). `team` is deprecated
  in favour of `primary_club`, and still the one the Clubs tab and the club
  filter read.
- `tournament_id` stays on the row, so tournament-wide lists don't need a join.
- Club names are free text, so "NYAC" and "New York AC" count as two clubs. Club
  separation (§11.2) and the Clubs tab compare a normalised key (case, whitespace
  and punctuation folded) until there is a clubs table (#12).
- `user_id` records who created the row (§2.5), not which person the fencer is. A
  link to the fencer's own account, for following their bouts or refusing to let
  them referee themselves, would be a separate column.
- A fencer in two events shows up twice in tournament-level fencer search, since
  they have two separate competitor rows. Fix is currently out of scope.

### 8.5 Event attributes and bout settings

**Status:** Partial. The first six attributes below are built (type through
qualifier, saved by the creation form). Issue: #186 (touches and time).

Event attributes the creation form collects. `type`, `weapon`, `gender`,
`age_category`, `rating_limit` and `qualifier` are columns; the rest are planned:

| Field | Values |
| --- | --- |
| type | individual, team |
| weapon | foil, épée, sabre |
| gender | male, female, other |
| age category | Y8, Y10, Y12, Y14, Cadet, Junior, Senior, Veteran, Open |
| rating limit | e.g. "D and under", "Open" |
| seeding | by rating, by ranking points, random |
| format | `direct_elimination` (new), `pool_then_direct_elimination` |
| qualifier | boolean |
| fees, referees | money; list of referee users |
| pool touches, pool time | default 5 touches, 180 s |
| DE touches, DE periods | default 15 touches, three 180 s periods; youth and veteran events often fence DE to 10 |

Generated bouts copy their touches and time limit from the event, so chapters 11
and 12 never hardcode them.

### 8.6 Freezing ended tournaments

**Status:** Planned.

`ended` freezes only the tournament row. Its events, staff and competitors stay
editable. Block writes to all of them once the tournament has ended.

### 8.7 Smaller fixes

**Status:** Planned.

- JSON casing: tournament, event, pool, bout and scoring bodies are snake_case;
  user and competitor bodies are camelCase. Pick one before the frontend reads
  more of them.
- `GET /scoring/match/{id}` returns newest first, but its description says "in the
  order they were recorded".
- Status guards the CRUD routes lack: a pool can be created in a stage that has
  started, a pool's referee can be changed after it has ended, and a DE can be
  deleted in any state.

---

## 9. Bout integrity

**Status:** Planned.

**What it is:** moving the decision of who won a bout from the referee's phone to
the server. Today the referee screen enforces the scoring rules and the server
records whatever it is sent. Once pools and brackets are computed from results,
that has to be the other way round: a stale tab, a retried request or a mistyped
URL must not change a result.

**Done when:**
- The server, not the referee screen, decides when a bout is over and who won.
- An ended bout's result can only change through an admin correction.
- Ending a bout and running its parent's transition happen in one locked
  transaction, with a concurrency test that ends two sibling bouts at once.

### 9.1 Server-side scoring rules

**Status:** Partial. Issue: #179.

- **Built:** touches, edits and revokes on bouts that are not `active` are refused
  (409).
- Reject touches for competitors outside the bout (400). Add the missing FK on
  `scorings.competitor_id`.
- Refuse a touch, or a points edit, that would take a side past `points_to_win`.
- Idempotency: a client-generated `request_id` on `POST /scoring` (unique per bout),
  so a retried touch is not double-counted.

Touches already stored on `upcoming` bouts still block pool re-seat (§11.2) until
the FK and cleanup land.

### 9.2 Bout result

**Status:** Planned. Issues: #178, #14.

The winner can't always be read off the touches. A bout can end at time with no
one at `points_to_win`, or on a priority minute with the score tied. So `/end`
stores the result on the bout:

| Column | Meaning |
| --- | --- |
| `winner_id` | one of the two competitors; required once `ended` |
| `competitor_1_score`, `competitor_2_score` | the live touch totals at the moment it ended |
| `end_reason` | `touches`, `time`, `priority` (chapter 17 adds `forfeit`) |

`/end` takes the winner and reason, and checks them against the live tally under
the bout row lock:

| Reason | Requires |
| --- | --- |
| `touches` | the winner is at `points_to_win` |
| `time` | the winner is ahead |
| `priority` | nothing about the score; a tie is allowed |

Until this is built, the advantage column stands in for a stored winner on tied bouts.
Pool results, DE advancement and placings read these columns, never a fresh sum of
touches. The referee screen keeps End bout for a win on touches, and gains a way to
end at time or on priority. Until the bout clock (chapter 15), the referee keeps
time separately and picks the reason by hand.

### 9.3 Bout constraints

**Status:** Planned.

- A CHECK makes `pool_id` and `direct_elimination_id` mutually exclusive.
- Both competitors must belong to the bout's event (§8.4), and the referee must be a
  staff member of its tournament.

### 9.4 Result correction

**Status:** Planned. Issues: #180, #17.

An admin fixes a result that was confirmed wrong. `POST /bouts/{id}/correct`,
admin only, replaces an ended bout's scores and winner and records who changed
it, from what, and why. This is the one exception to forward-only lifecycles
(§A.2); no status moves backwards.

- A pool bout can be corrected until the DE is drawn, since the draw freezes the
  ranking into the DE entries (§12.1).
- A DE bout can be corrected while its next-round bout is still `upcoming`. That
  bout is rebuilt with the corrected winner in the same transaction.

### 9.5 Parent-row locking

**Status:** Partial. Issue: #181. The DE side is built (§12.3). The pool-stage side is built for pool start, pool end and stage start, under the stage row lock then the pool row lock; the stage still ends only by confirm or the manual end (§11.4).

This is the shared mechanism for derived transitions (§B.2). Ending a bout locks
its parent row (`SELECT … FOR UPDATE` on the pool stage or DE) and runs the
parent's transition before committing. Chapters 11 and 12 plug their transitions
into it.

---

## 10. Tournament setup

**Status:** Partial. The creation form saves and the dashboard starts and completes
a tournament; staff and check-in are still to build.

**What it is:** everything an organizer does before the first bout. That means
creating the tournament and its events, importing fencers from askFRED or USA
Fencing, adding staff, and checking fencers in on the day.

**Done when:**
- An organizer can create a tournament with its events and admins from the creation
  form, and add its fencers and referees from the dashboard.
- They can check fencers in and start the tournament, all against the real API.

### 10.1 Tournament fields and lifecycle

**Status:** Partial.

- Built: venue, sanctioning authority (ASA, USFA, USACFC, NCAA, NJSIAA, or
  none), visibility (Private or Public, default Private; §7.3), and the location
  picker. Picking a geocoder result sends it as the nested `location` (`latitude`,
  `longitude`, and `city`/`state_code` when the result has them). Still missing:
  organizer contact, fees, description.
- Starting a tournament requires at least one event. Completing it requires every
  event to be `ended` or `cancelled`, so an event that never ran doesn't block it.
  Only the dashboard checks the first rule, and nothing checks the second yet: the
  server accepts both transitions on status alone, and events can't reach `ended`
  until §10.2 exists.

### 10.2 Event lifecycle

**Status:** Partial. Issue: #195. `ended` is set when the DE final ends; `active` when the pool stage starts.


**Status:** Planned.

- An event is created together with its stages. A `pool_then_direct_elimination`
  event gets one `pool_stage` and one `direct_elimination`. A
  `direct_elimination` event gets only the DE.
- Event status follows its stages: `active` when the first stage starts, `ended`
  when the DE completes. An admin can cancel it while `upcoming`
  (`upcoming → cancelled`). `ended` is set when the DE final ends (§12.4); `active`
  when its pool stage starts, by its first bout, `POST /pool-stages/{id}/start` or
  a confirm (§11.4), in the same transaction and at the stage's `started_at`.
- The events list gains a weapon/gender/age filter, and shows Past / Live /
  Upcoming from `status`.

### 10.3 Staff

**Status:** Partial. Issues: #16, #20. The Referees tab is on the tournament
dashboard (§4.6) and shown only to the tournament's admins, who hold the role that
adding, removing and assigning pools need (§7.2). The rest is planned.

- Add Referees and Assign pick an event and a pool (both required) and optionally
  a bout of it. Pools offered are those not `ended`, from one
  `/pool-sheets?event_id=` request per event; bouts offered are only the
  `upcoming` ones. With a bout picked the referee is set with `PATCH /bouts/{id}`
  (§11.2); with only a pool, with `PATCH /pools/{id}`, which covers the pool's
  upcoming bouts that follow it (§11.1). Add Referees applies the same after its `POST`; someone already
  on the staff gets that `POST`'s 409, whose message names their role, and is not
  assigned, since Reassign on their card moves them instead.
- A pool or bout that already has a referee lists them beside it ("Pool 2 · Yan
  Wang"). Picking one held by someone else warns that they will be replaced, and a
  second submit replaces them; if the holder changed in between, it warns again.
  For a pool that's the pool's referee only, since its bouts with their own referee
  keep them. Nothing the referee already holds needs a warning.
- Removing a referee in Edit Mode clears them from their upcoming bouts and the
  pools that haven't started, in the same transaction; ended bouts keep them as
  their record. While they're occupied (§4.6), running a started pool or an active
  bout, removing them is refused (409) until that is reassigned.
- Assign and Reassign on a card send one `PUT /tournaments/{id}/users/{user_id}/assignment`
  with `to` (a pool, or a bout of it) and, for a Reassign, `from` (what they
  held; a tableau bout goes by its `bout_id` alone, and only a bout of this
  tournament is cleared). In one transaction it clears `from` if they still hold it, then assigns
  `to` like the pool and bout updates above, so a failed move changes nothing and
  a retry lands the same way. Only an upcoming bout or an unstarted pool can be
  cleared or take them (409), and the user must be a referee of the tournament (400).
- Unassign, on an assigned card after a confirmation, sends `referee_id: ""`: to
  `PATCH /pools/{id}` when they referee the whole pool (`assignment.pool_referee`),
  else to `PATCH /bouts/{id}` for their bout. A started pool keeps a referee (409),
  so it can only be reassigned.
- Each card shows the referee's status and current or next bout (§4.6).
- Not built: the creation-flow step.
- The creation form's free-text "Admins" field (comma-separated emails) resolves
  emails to users and adds them as admins.
- A Staff screen under the tournament for admins.
- Block staff changes once the tournament has ended (§8.6).

### 10.4 Import

**Status:** Completed. Issues: #80, #84, #85, #208.

The admin drops an askFRED or USA Fencing export into Add Fencers, on the tournament
dashboard or an event's dashboard (§4.6), reviews it, and commits it. That creates
one competitor row per event entered, with name, club and rating.

- **Built:** the parser (`frontend/src/features/competitor/lib/parse-competitor-import.ts`). It maps headers,
  checks ratings and birthdates, finds duplicates by member number, and caps
  uploads at 2 MiB and 5000 rows, with tests.
- **Sample:** the dropzone says it takes only `.csv` and opens a
  sample CSV in a dialog, whose Download Sample CSV button saves it as
  `sample-competitors.csv`. The sample is the valid rows of #80's example upload
  (`EXAMPLE_COMPETITOR_IMPORT` in `features/competitor/constants.ts`), and a parser test keeps every row of it valid.
- **Events:** rows join events by their Event column, matched by name ignoring case.
  On an event's dashboard every row joins that event, and the column verifies the
  file: a row naming another event is flagged "Listed for …, not …" and blocks the
  save, while a blank one is taken as that event. Duplicates are per event, so
  one member number can enter two events in one upload. Rejected files and parse
  errors show inline.
- **Review:** rows are grouped by event under a summary line. A card with a problem
  says "Missing …", "Missing event", "No event named …", "Listed for …, not …",
  "Already in …" or "Listed twice for …". A fencer is the same one as an existing
  or listed fencer in that event when the member numbers match, or, without a member
  number, when the first name, last name and birth date match. Cards can be edited or removed, and "Add N
  fencers" stays blocked while anything is flagged.
- **Commit:** "Add N fencers" sends every row in one
  `POST /competitors/batch-create` (§2.5) and reports how many were added and
  skipped. Failed rows stay in the review with their per-item error. If the request
  fails without a response, the save may still have gone through, so the button
  becomes "Check what was added": it re-reads the events, which flags any fencer
  already added as "Already in …" before anything can be sent again.

### 10.5 Check-in

**Status:** Completed. Issue: #197.

Admins mark fencers present on the day with `competitors.checked_in_at` (nullable
timestamp). `PATCH /competitors/{id}` with `{"checkedIn": bool}` sets it to now or
clears it, admin only (§2.5). `GET /competitors` filters by `eventId`, and
`GET /tournaments/{id}/role` tells the frontend whether to show admin controls
(§2.3).

Check-in happens only on the management dashboard's Fencers tabs (§4.6); the public
spectator screens show no admin controls, whoever is signed in. The dashboard shows
"N/M checked in", with each fencer marked Present or Absent. Its Edit Mode
("Exit Edit Mode" leaves it) selects rows, and a bottom bar marks the
selection Present or Absent with one `POST /competitors/batch-check-in` (§2.5). The count covers every fencer matching the
search and filters, not just the ones loaded: `GET /competitors` returns it as
`checkedIn` next to `total`.

Only checked-in fencers are placed into pools (§11.2): proposing pools uses only
them, and creating or editing a pool rejects a fencer who isn't checked in (400).
Clearing a check-in later leaves the fencer in any pool they're already in.

### 10.6 Creation form (`/admin/tournaments/new`)

**Status:** Partial. Issues: #136, #252, #348, #474.

- **Tournament page:** the tournament fields (§10.1), then a collapsible Create
  Events section listing one card per event by name ("Event 2" until it has one),
  then Discard Tournament and Continue. Add Events adds a blank event to the draft
  and opens it on the event page; it stays available in edit mode. An unsent card still
  missing required fields shows a red "Missing: ..." list of them. Edit Mode
  (disabled until there's an event) turns on edit mode, where each card gets a
  checkbox and a pencil that reopens its event, until
  Exit Edit Mode or until every event is removed. Checking events shows a selection
  bar ("2 selected", Clear) whose Remove asks to confirm, naming the events, before
  removing them. An event added but left with nothing filled in (Add Events, then
  Back) is dropped when the page shows again.
  Removing an event an earlier Continue already sent deletes it on the server first,
  and keeps it with an error under its card if that fails.
- **Event page (`/admin/tournaments/new/event?id=`):** the attributes in §8.5 for
  one draft event, with Weapon and Gender Mix as chip rows. Edits go straight into
  the draft. Continue checks the event and goes back. Discard Event asks to
  confirm, then drops the event and goes back; one an earlier Continue already
  sent is deleted on the server first, and stays with an error if that fails.
  Back always goes back, keeping an unfinished event in the draft for its card to
  flag.
  An id that isn't in the draft says so and links back.
- **Continue:** checks the tournament fields (marking empty ones), that there is
  at least one event, and that every unsent event is complete, naming any that
  aren't. It then sends the tournament (`POST /tournaments`, or `PATCH` once it
  exists) and every unsent event in parallel (`POST`/`PATCH /events`). When all
  succeed it clears the draft and opens the tournament dashboard (§4.6). Otherwise
  it stays, names what failed with each event's error under its card, and keeps
  the draft; each server id is written to the draft as soon as it arrives, so the
  next Continue sends only what failed. Editing a sent tournament or event marks it
  to be sent again. The form is disabled while anything saves.
- Authority is optional: None, or one of the authorities in §2.2.
- The form sends the picked location as the nested `location` object (dropping
  `city`/`state_code` when the geocoder result has none), the date and time as
  the admin's local time converted to an instant, a blank rating as `U`, and
  `visibility` from a Private/Public choice that starts on Private. A draft saved
  before the choice existed sends Private.
- **Draft:** the whole form, events included, is kept in sessionStorage, so a
  reload or the trip to the event page doesn't lose it. Its key starts with
  `account:`, so logging out clears it, and so does signing in as a different
  account than the one that owned it (an expired session skips logout). The same
  account signing back in keeps its draft. Discard Tournament on the tournament
  page asks to confirm, then empties it, events included.
- **Fencers:** fencers are added from the tournament dashboard (§4.6, §10.4); the
  form no longer holds or sends them, except a Fresh demo's fencers (§1.7).
- **Accepted risk:** requests carry no idempotency key, so a create that succeeds
  on the server but fails on the network can be duplicated by the retry.
- **Planned:** adding staff and showing the competitor and staff counts on the
  new tournament (#252). Adding an event to an existing tournament has no screen.

### 10.7 Organizer console (`/admin`)

**Status:** Partial.

Planned as a hub for the organizer's tools; until it exists, `/admin` redirects to
the admin home (§4.5). The admin home already lists the caller's tournaments with
`GET /tournaments?mine=true`; it moves to `GET /users/{me}/tournaments` when that
endpoint exists. The tournament dashboard (§4.6) is the console's per-tournament
page.

On the day, the admin checks fencers in, starts the tournament from its dashboard
(§4.6), generates pools (which creates bouts, so it needs the tournament `active`),
assigns referees, and generates the DE once pools end.

---

## 11. Pools

**Status:** Partial. Seeding, the pool and stage transitions and the pool
sheet are built; generation is partial (Propose and Create APIs and the Generate
Pools sheet are built; adjusting a proposal isn't), and stage results and the
screens are planned.

**What it is:** the first round of an event. Fencers are split into pools of about
six or seven, equally strong and with clubmates apart, and everyone in a pool
fences everyone else. The pool results rank every fencer in the event, and that
ranking seeds the tableau.

**Done when:**
- An admin can generate, adjust and save pools for an event.
- Referees fence them, and the pool stage ends when an admin confirms the results, with a final ranking.

### 11.1 Pool data

**Status:** Completed. Pool create (§11.2), `POST /bouts` and pool edits all copy
from the pool under the pool stage lock.

- `pools.number` (≥ 1, unique per pool stage) labels the pool, and `pools.strip`
  is its strip assignment.
- `bouts.slot` (≥ 1, unique per pool) is a pool bout's place in the pool's bout
  order. Bouts created in one batch share a `created_at`, so the order needs a
  column. The same column holds a DE bout's bracket position (§12.1): which of
  `pool_id` and `direct_elimination_id` is set says what the slot is a position
  in.
- A pool's fencers are the competitors in its bouts. There is no pool-fencers
  table.
- A pool's bouts copy its strip (`location`), referee and number (`group_number`).
  Editing any of those on the pool updates its upcoming bouts in the same
  transaction, so they never go stale. The referee reaches only the bouts that
  follow the pool: those with none or the pool's previous referee. A bout given its
  own referee keeps them through any change to the pool's.

### 11.2 Pool generation

**Status:** Partial. Issues: #56, #153.

Generation is three steps, all admin only and only while the pool stage is
`upcoming`. The admin reviews and adjusts the proposal before anything is saved.
Creating pools creates bouts, which requires an `active` tournament (§2.8), so
pools are generated after the tournament starts.

The event dashboard's Generate Pools (§4.6) runs Propose on the event's checked-in
fencers and sends the proposal to Create unchanged. Still to do: adjusting the
proposal in that sheet before it's created.

1. **Propose** (Partial): `POST /pool-stages/{id}/proposed-pools` takes
   an optional `{competitor_ids}` and returns
   `{pools: [{number, fencers: [{competitor_id, first_name, last_name, rating,
   rating_year, team}]}]}` without saving anything, each pool's fencers in seed order. The
   stage must exist (404), be `upcoming` and have no pools yet (409); existing
   pools are changed by re-seating. Omitted, `competitor_ids` defaults to the
   event's checked-in fencers; a supplied list is 4 to 1,000 (422 otherwise), and
   a listed fencer who is not checked in is a 400 (`competitor <id> is not checked
   in`). Every competitor must exist
   and be entered in the stage's event, and none may be listed twice (400), so
   any proposal can be sent to Create as is. Pools are capped at the smaller of
   `max_competitor_per_pool` and 10, Create's limit. `poolstage.GenerateSeed`
   does the seeding:
   - Rank by rating, then by rating year (more recent first), with a random draw
     between equals.
   - Make the fewest pools of at most `max_competitor_per_pool`, with sizes as
     equal as possible (e.g. 20 fencers, max 7: pools of 7-7-6). A field that
     cannot fill pools of 4 up to that maximum (e.g. 7 fencers, max 6), or needs
     more than the 100 pools Create takes at once, is a 400, since Create would
     reject the pools.
   - Deal the ranking out in a snake (1→A, 2→B, 3→C, 4→C, 5→B, …).
   - Keep clubmates apart, as FIE o.68.2 keeps compatriots apart. Each slot takes
     the best remaining seed with no clubmate in that pool. A fencer passed over
     moves down the seed order, across tiers if need be, and is first in line for
     the next slot. A fencer with no clubmate-free pool left keeps their slot.
     Clubs match case-insensitively, and an empty club never clashes.
   - Planned additions: cap `max_competitor_per_pool` at 12, the largest size with a
     standard bout order, and match clubs by the normalised key in §8.4. #153 asks
     for clubmates who do share a pool to fence each other first.
   - Still to do: rating years aren't stored, so every fencer counts as year 0
     and ties within a letter fall to the draw; and Propose is
     open to any signed-in user until roles land (§7.2).
2. **Create** (Partial): `POST /pools` takes the adjusted pools
   (`{pools: [{pool_stage_id, number, strip?, start_time?, referee_id?, fencers}],
   points_to_win, time_limit_seconds}`, all in one stage) and creates each one
   with every round-robin bout, under the stage lock below. It needs an active
   tournament. It does not check check-in yet. Fencers take grid positions in the order each pool lists them,
   which Propose returns in seed order. Bouts follow the standard order for the
   pool's size, which spreads each fencer's bouts out. A pool needs 4 to 10
   fencers (400 otherwise): neither the FIE nor USA Fencing allows pools of 2 or
   3, so they have no standard order. Every fencer must be
   entered in the stage's event (400) and not already in one of the stage's
   pools (409). Still to do: bouts take touches and time from the request
   (default 5 and 180) rather than the event's (§8.5), pools are capped at 10
   fencers rather than 12, and create is open to any signed-in user until roles
   land (§7.2).
3. **Re-seat** (Partial): `PATCH /pools/{id}` with `fencers` (4 to 10, 422
   otherwise) replaces a pool's fencers and regenerates its bouts in one
   transaction, under the stage lock below. Only an admin of the pool's
   tournament may re-seat it (403, from their `tournament_users` role). Fencers
   are seated in the order listed, as in create. The new bouts keep the old
   bouts' `points_to_win` and `time_limit_seconds` (a pool whose bouts disagree
   on them is refused with a 409 rather than silently changed), and take any
   `strip`, `referee_id` or `number` change in the same patch. It needs an
   active tournament and an upcoming stage (409). It refuses a pool that has
   started or has a bout that isn't upcoming (409), so nothing fenced is lost.
   The fencer checks match create: 4 to min(stage maximum, 10) fencers, none
   listed twice, all entered in the stage's event (400), and none in another of
   the stage's pools (409); fencers already in this pool may stay. Moving a
   fencer is two patches: take them out of one pool, then add them to the
   other. Still to do: an upcoming bout can still hold touches until §9.1
   lands, and re-seating such a pool is refused with a 409 rather than
   discarding them.
4. **Referee** (Built): `PATCH /pools/{id}` with `referee_id` sets the pool's
   referee and copies it onto the upcoming bouts that follow it (§11.1). `referee_id: ""` unassigns
   them the same way, except from a pool that has started, which keeps a referee
   (409) and can only be given another.

Create and re-seat lock the pool stage row (`SELECT … FOR UPDATE`) and run every
check inside that transaction. Without the lock, two requests can seat the same
fencer in two pools, or re-seat a pool that has just started.

### 11.3 Pool results

**Status:** Partial. The pool sheet and the stage results are built, with the
pool sheet's to-dos below.

Two reads share one standings function (`pool/standings.go`):

- **Pool sheet** (built): `GET /pool-sheets` and `GET /pool-sheets/{id}` return,
  per pool, its number, strip and status, its fencers with their standings, and
  every bout in slot order with each side's score. The pool and each bout also carry
  their `referee` (`id`, `first_name`, `last_name`), null when unassigned, which the
  Referees tab uses to warn before replacing one (§10.3). This is what the Pools tab and
  the pool screen read (§11.6). The list takes `event_id`, `ids` (up to 100 pools,
  which may span events, for pinned pools, §6), or both, and is paginated.
  - Filters (all optional, combined with AND): `q` (max 120 chars, trimmed): a pool
    matches when any of its fencers fuzzily matches by full name or club, or its
    title ("Pool 3 · Strip 2") contains `q`; `fencer` and `club` (substrings of a
    fencer's full name in "First Last", "Last First" or "Last, First" order, max 242 chars, and club, max 120); `status` (`upcoming`,
    `active`, `ended`: neither, started but not completed, completed); `number` (pool number, >= 1). `sort` is
    `number` (default), `start_time` or `strip` (natural order), the last two with
    missing values last. Unfiltered, the order is unchanged. Bad values answer 422;
    the existing 400s are unchanged.
  - `total` counts the filtered pools. The response also carries `options`
    (`pool_numbers`, `fencers` as "First Last", `clubs`) over the pools `event_id` /
    `ids` select, ignoring the query, sort and page, so a screen can build its
    filter choices and suggestions from one request. They are empty past the first
    page (`offset` > 0). A fencer's club is their primary club, else their team, as on Pool Results.
  - It is a read-only view over `pools`, `bouts`, `scorings`, `competitors` and `users`,
    not a stored resource. It lives in the pool feature but reads those tables
    with its own SQL, because `bout` imports `pool` and `scoring` imports `bout`.
  - Still to do: fencers come from the pool's bouts and are positioned by
    registration order, which can differ from the order create seats them in
    (§11.2). Until `bouts.winner_id` exists (§9.2), the winner is the higher
    score, else the fencer with advantage (§2.8).
- **Stage results** (built): `GET /events/{id}/pool-stage-results` returns the
  overall ranking of the event's latest pool stage, computed from ended bouts:
  each fencer's place (shared when tied), standing, club, pool number and status.
  The status is `pending` until the tableau is drawn, then `advanced` for fencers
  with a DE entry and `eliminated` for the rest. It returns every matching fencer
  in one response, unpaginated on purpose: a live ranking shifts between page
  requests, so offset pages repeat or skip fencers. It returns an empty list for
  an event with no pool stage, and not found for an unknown event (a non-UUID id
  is 422). It takes `q` (max 120 chars, trimmed; fuzzy match on fencer full name
  or club), `status` (`pending`, `advanced`, `eliminated`) and `pool` (number,
  >= 1); a bad value answers 422. The whole stage is ranked first and then
  filtered, so `place` stays the overall stage place. The response also carries
  `options`: `statuses` present across the whole stage (pending, advanced,
  eliminated order) and `pool_numbers` (distinct, ascending), ignoring the query;
  both are never null. It lives in the event result feature beside the final
  classification. Each pool's grid comes from the pool sheet.

| Column | Meaning |
| --- | --- |
| V | victories |
| M | bouts fenced |
| V/M | win ratio, the primary sort key |
| TS / TR | touches scored / received |
| Ind | indicator = TS − TR, the second sort key |

Overall ranking: V/M desc, then Ind desc, then TS desc, otherwise tied. That
ranking seeds the DE, so the results endpoint and the DE draw (§12.2) share one
standings function.

V comes from `bouts.winner_id` (§9.2), not from comparing scores. A bout won at
time can be `V3`–`D2`, and a priority win can be `V2`–`D2`. Until §9.2 is built,
V comes from the higher score, else the fencer with advantage. The same rule picks
the pool sheet's winner and the DE placings.

### 11.4 Pool and stage lifecycle

**Status:** Completed. The pool and stage transitions follow the bouts (§9.5), and
an admin can still force them by hand (§2.6).

- **Built:** an admin starts and ends pools and the stage by hand. A stage needs at
  least one pool to start and every pool completed to end. A pool needs a referee
  and an active stage to start, and every bout ended to end. Confirming the stage
  (§2.6) ends it and fills the pools' timestamps.
- **Automatic:** a pool starts with its first bout and ends with its last, and
  the stage, and with it the event, starts with its first bout. Each runs in the bout's own transaction,
  under the stage row lock then the pool row lock, and adds no refusals. The stage
  ends when an admin confirms it (`POST /pool-stages/{id}/confirm`), never by
  itself. The manual routes stay for an admin to force an edge case. A pool counts
  as started from its first bout, so the rules keyed on that (unassigning its
  referee, re-seating, deleting it, the referee showing as occupied) apply from then.
  A migration completed the pools that were fully fenced before this.

Withdrawals are out of scope (chapter 17). Until then, a fencer who leaves
mid-pool leaves their remaining bouts `upcoming`, and the stage cannot end.

### 11.5 Competitor seed

**Status:** Planned.

The seed from §11.2, the fencer's pool seed, is written to `competitors.seed` (§8.4)
when the pools are created, so the Pools tab and later stages can show it. It ranks
fencers by rating going into pools. The tableau uses a separate seed, from the pool
results, stored on the DE entry (§12.1).

### 11.6 Pooling tab and pool screen

**Status:** Partial. Issues: #127, #438. The pool list and pool page read the pool sheets
API, and the pool results read the stage results (§11.3).

- **Pool list:** the event's pools from `GET /pool-sheets?event_id=…`, each showing
  either its V/D grid or its standings (place, fencer, V, V/M, TS, TR, Ind), with a
  link to the pool page. Pools can be searched by fencer or club name (focusing the
  empty search lists the first five of each, so it shows what can be searched; picking
  one applies it as that fencer or club filter and clears the search),
  filtered by fencer, club, status and pool number, and sorted by pool number,
  start time or strip. A `?fencer=` link (from the fencer dialog, §4.3) opens it
  with that fencer's filter applied. Search, filters and sort run on the server
  (§11.3), and the list loads every matching pool at once, with no infinite scroll
  (#438): one request for up to the endpoint's 100, and the remaining pages together
  past that. The filter choices and suggestions come from the response `options`. A
  pool can be pinned (§6.3), and pinned pools in the list lead it.
- **Pool results:** the tab's second view (`?view=results`) lists every fencer in
  the stage ranking with their place, club, status, V, V/M and TS. It can be
  searched by fencer or club name and filtered by status and pool number, all on
  the server (§11.3), and loads every matching fencer in one request (#438); the
  legend and filter choices come from the response `options`. It shares its search
  with the pool list while the Pools tab is open, so switching views keeps what was
  typed and leaving the tab clears it; each view's filters are its own.
- **Pool page:** one pool from `GET /pool-sheets/{id}` (not found for an unknown or
  malformed id): its status, fencer count, V/D grid and standings. Tapping a bout in
  the grid shows that bout: its fencers, scores, winner, status and strip; a
  `?bout=` link (from the event Fencers tab's bout dialog, §4.4) opens with that
  bout shown. It also lists the bout's score history as on the referee screen, undone
  touches included and marked, refreshing every 10 s while the bout is active. For the
  tournament's staff (any role from `GET /tournaments/{id}/role`) it links to that
  bout's referee screen (§5.1).
- The pool list, pool results and pool page refresh every 10 s (§14.1).
- Club short codes and fencer country are not shown yet, since the data has neither.

---

## 12. Direct elimination

**Status:** Partial. Draw, advancement and completion are built; the start guard (§12.3) is not.

**What it is:** the knockout round. The pool ranking seeds a bracket, with byes for
the top seeds when the field isn't a power of two. Each bout's winner moves on
until one fencer is left. Spectators watch the bracket fill in live.

**Done when:**
- An admin can draw a tableau from the pool ranking.
- Each bout's winner advances as soon as the next bout's other fencer is known.
- The final completes the DE and the event, and the Tableau tab shows it all live.

### 12.1 Bracket data

**Status:** Built.

**Entries.** `direct_elimination_entries(direct_elimination_id, competitor_id, seed)`
is the tableau's seed list: one row for each fencer who made the cut, written by
the draw (§12.2).

- `seed` is the fencer's tableau seed: their place in the pool ranking, 1 being
  the top. It is not `competitors.seed`, which is the pool seed from before pools
  (§11.5). Both `seed` and `competitor_id` are unique within a tableau.
- A fencer cut after pools has no entry, and neither does one who withdrew and left
  the ranking (chapter 17). Their placing comes from the pool ranking (§13.1).
- The number of entries sets the bracket size, and so which top seeds get a bye. A
  bye has no bout, so a bye fencer appears only in the entries until the second
  round, when advancement (§12.3) reads their entry to seat them.
- The tableau (§12.5) and the placings (§12.4) read seeds from here.

For example, if 12 fencers make the cut, the bracket is 16 and seeds 1–4 have byes.
The draw writes 12 entries and 4 bouts (8 v 9, 5 v 12, 6 v 11, 7 v 10). Seeds 1–4
are in no bout until the round of 8.

The draw writes the entries once and nothing recomputes them. Pool corrections stop
at the draw (§9.4), so the entries are a frozen copy of the final ranking. From then
on they, not the pool results, are what the tableau trusts, so an organizer can
correct a seed without touching pool results (how is an open question in §C). They
are rows of the DE rather than a column on competitors, so the unique seed, the
draw's single write and the cleanup when the DE is deleted all belong to the DE.

**Bouts.**

- `bouts.direct_elimination_id` and `bouts.round_size` record a DE bout's round
  (the number of fencers in it: 64, 32, …, 2 is the final).
  - A DE bout uses `bouts.slot` (§11.1) as its 1-based position in the round,
    top to bottom, with `competitor_1` as the top fencer.
  - `direct_elimination_id` and `round_size` are both set or both null.
  - The bouts at slots 2k−1 and 2k feed slot k of the next round.
  - `(direct_elimination_id, round_size, slot)` is unique. Postgres treats nulls
    as distinct, so this index and the pool's `(pool_id, slot)` never collide.
  - A bout belongs to a pool or a DE, never both, and has a `slot` exactly when
    it belongs to one.

### 12.2 Draw

**Status:** Partial. `POST /direct-eliminations/{id}/generate` is built; touches and time come from the request (default 15 and 540 s, the three 180 s DE periods as one clock) until §8.5.

`POST /direct-eliminations/{id}/generate`, admin only, while `upcoming`, and only
once the event's pool stage has ended:

- It takes the pool ranking, applies an optional cut (e.g. advance the top 80%),
  breaks remaining ranking ties at random, and writes the entries.
- Fencers tied at the cut line all advance, so the cut can let in more than its
  percentage. The random tiebreak runs only after the cut.
- `n < 2` after the cut is a 400. One fencer has no final to fence, so the DE would
  never complete.
- The bracket size is the next power of two ≥ n. Seeds are placed in standard
  bracket order (1 v 64, 32 v 33, …), and the top seeds receive byes for the empty
  positions.
- The draw creates the first-round bouts, one per position with two fencers; a bye
  has no bout. It also creates any second-round bout between two bye fencers, since
  no first-round bout feeds it (e.g. 5 fencers in a bracket of 8 seat 2 v 3). A DE
  bout is only ever created with both fencers known, so `competitor_1_id` and
  `competitor_2_id` stay required.
- DE bouts use the event's DE touches and periods (§8.5), with a 1-minute break.

### 12.3 Advancement

**Status:** Partial. Issues: #181, #203. Advancement is built and runs from both
`POST /bouts/{id}/end` and `POST /bouts/{id}/result`; the start guard is not.

- A next-round bout is created as soon as both of its feeders are known: the
  winners of the bouts at slots 2k−1 and 2k, or a bye fencer and one winner in the
  second round. Waiting for the whole round would hold up every fencer behind the
  slowest bout.
- Advancement runs in the transaction that ends the bout, under the DE row lock.
  That way a crash cannot end a bout without advancing its winner, and two
  neighbouring bouts ending at once cannot both miss the other's result. The insert
  uses `ON CONFLICT DO NOTHING` on the unique slot index. The new bout copies its
  feeder's touches and time, with no referee.
- A DE bout that would end tied with no advantage is refused (409): start overtime
  first.
- A DE bout can't end once its DE has ended (409, "the direct elimination has already
  ended"), so nothing is seated into a finished tableau.
- A DE bout can only start while its DE is `active`. Not built yet.

### 12.4 Completion and placings

**Status:** Completed. Issue: #203.

- The final ending completes the DE and the event. The DE can end from `upcoming` or
  `active`, since nothing starts it yet. `POST /{id}/complete` is refused (409)
  while the final has not ended, and once the DE has ended.
- Final placings: 1, 2, 3 and 3 (no bronze bout, so both losing semifinalists
  place third), then by round of elimination, ties within a round broken by
  tableau seed.

### 12.5 Tableau endpoint and tab

**Status:** Completed. Issues: #156, #100, #168.

- `GET /events/{id}/tableau` (public) returns every round from the bracket size
  down to the final, each with its bouts in slot order and each fencer's seed.
  Rounds not yet created come back with no bouts.
- Response shape: `{ "rounds": [{ "size": 8, "bouts": [...] }] }`, largest round
  first, `size: 2` being the final. Each bout carries `id`, `slot` (1-based, top
  to bottom), `status` (`upcoming`, `active` or `ended`), `location` (the strip,
  `null` until assigned), `top` and `bottom` fencers (`id`, `first_name`,
  `last_name`, `club`, `seed`), and `top_score` and `bottom_score`, and `winner_id` (`null` until the bout ends; on a tied score, the fencer with advantage). `club` is the
  fencer's primary club and is `null` when they have none.
- Scores are `null` while the bout is `upcoming`; once it has started they are
  the sum of the fencer's unrevoked scorings, `0` if there are none yet.
- `rounds` is `[]` when the event has no direct elimination or no entries.
  A bout whose fencer has no entry row is corrupt data and returns a 500.
- The Tableau tab shows the bracket by round, with live scores on active bouts.
  Positions without a bout (byes, rounds not yet created) show as "TBA". A row of
  round buttons follows the bracket as it scrolls, and picking one scrolls the
  bracket to that round (#168). A list view of the selected round and a name/club
  search sit alongside the bracket. A `?q=` link (from the event Fencers tab's bout dialog,
  §4.4) opens with that search filled in, on the round it matches. The tab
  refreshes every 10 s (§14.1).
- Each bracket bout shows its location ("TBA Location" when it has none) and a
  pin toggle that stores the bout with its event in `bouts` (§6.1). TBA positions have no bout
  to pin, so their pin is disabled (#337).
- Tapping a drawn bout card, in the bracket or the list, opens its matchup, status,
  round, strip and score history (§2.9). TBA slots don't open. Staff referee tableau
  bouts from the event dashboard (§4.6).

---

## 13. Results

**Status:** Planned. Issue: #129.

**What it is:** the final standings of every event, published on the event page and
exported in the format the ratings authorities import.

**Done when:** every ended event shows its final placings, and an admin can export
them.

### 13.1 Placings

**Status:** Planned.

`GET /events/{id}/results` returns the final placings (from the DE, §12.4, or from
the pool ranking for fencers cut after pools) with name, club, rating and place.

### 13.2 Export

**Status:** Planned.

Admins export placings in askFRED / USA Fencing format.

### 13.3 Results tab and podiums

**Status:** Partial. The tab is built; podiums are planned.

The Results tab shows the event's final placings from `GET /events/{id}/results`
(place, name, club, rating), the same list as the dashboard's Results tab (§4.6),
or "Results appear once a stage ends." while there are none. The tournament
overview links each ended event's podium. The tab appears only once the event's tableau has started
(§4.4), since it shows tableau placements.

---

## 14. Live updates

**Status:** Completed. Live scores poll; push (SSE) is not built.

**What it is:** spectators see scores and brackets change as they happen, without
reloading. This chapter also covers the one scoring action still missing from the
referee screen in scope, the épée double touch.

**Done when:**
- Spectators see scores update without reloading.
- Referees can record an épée double touch.

### 14.1 Live scores

**Status:** Completed. Issues: #13, #102.

The screens that show bout scores poll every 10 seconds: the pool page, the Pools
tab (list and results views), the Tableau tab, and the Pinned Pools and Bouts tabs.
Polling pauses while the browser tab is hidden and catches up when it is visible
again. New data replaces the old in place, with no loading state, and the screen
shows when it was last updated ("Updated 15s ago"). A failed refresh keeps what is
shown, says it couldn't refresh and retries on the next tick. SSE or other push is
not built.

### 14.2 Double touches

**Status:** Completed.

In épée, a double touch is one action that awards both fencers a touch. A double
at one touch from the end (4–4, 14–14) is annulled, because both fencers can't win; the server refuses it and
the button is disabled. There are no doubles in overtime. Endpoint and rules are in §2.9, the screen in §5.2.

### 14.3 Cached reads

**Status:** Completed.

The polled reads come from Redis, so many spectators polling cost one database read
per key per 15 seconds. Every key lives 15 seconds (the scoring history, §2.9, also
15 seconds):

- `pool:{id}:sheet`: a pool's full sheet (header, fencers, bouts).
- `direct-elimination:{id}:tableau`: a tableau's full body.
- `pool-stage:{id}:bouts`: a pool stage's bout rows, which the stage results read.

Every read goes through `cache.Fetch`: a hit returns the stored value, a miss loads
from Postgres and refills the key. A write only drops keys and never writes through.
Each key has a generation token, so a read that started before a write cannot refill
the key with the old value. Dropping happens after the write commits, and a failed
drop is logged, never returned.

Visibility (a missing or hidden event or pool) is checked uncached before a cached
key is read, so the cache never serves something the caller may not see.

| Write | Drops |
|---|---|
| Score, double touch, edit or revoke a scoring; record a bout result; start overtime | the bout's pool sheet, stage bouts and tableau |
| Create, update, claim, transition, end or delete a bout | the same, for that bout |
| Move a bout's referee | the same, for both bouts, plus the pools involved |
| Create pools, replace a pool's bouts, move a pool's fencers | the stage's pools and the stage bouts |
| Update, start, end or delete a pool | that pool and its stage |
| Confirm a pool stage | the stage's pools and the stage bouts |
| Remove a tournament user | the pools and upcoming bouts they referee |
| Save a bout's clock, change a referee mode, draw a tableau, delete a stage or event | nothing |

Competitor and user name or club edits are not dropped; they show once the 15
seconds pass.

---

## 15. Bout clock

**Status:** Partial. The clock, saving its time, ending at time and priority
(overtime) are built; periods are not.

**What it is:** the referee runs the bout's clock on the same screen as the score,
instead of on a separate timer.

The referee picks it when choosing how to referee a bout (§5.1). With it, End bout
short of the winning score waits for 0:00 (§5.2). A tie at time goes to overtime.

- **Built:** Start/stop, and a countdown from the bout's `time_limit_seconds`
  (540 for a DE bout that has none, 180 for any other). It runs only while the bout is being scored,
  stops on every touch (each touch is a halt), and stops itself at 0:00, shown as
  "Time".
- **Built:** the referee can wind the clock back or forward while the bout is
  active. −10s and +10s buttons change the time remaining, and tapping the time
  stops the clock and opens an editor that takes `m:ss` or plain seconds, up to
  the time limit. A running clock keeps running after ±10s; winding back from
  "Time" lets it run again.
- **Built:** the screen saves the elapsed time to `clock_elapsed_ms`
  (`PUT /bouts/{id}/clock`) at every halt (stop, touch, card, ending the bout,
  reaching 0:00), on every change of the time, and every 5 seconds while it runs.
  A reload or another phone opens the bout with the clock stopped at the saved
  time, at most 5 seconds behind. Saves don't go through the scoring queue (§5.2), so they never
  block a touch; a failed save shows a notice and the next save retries it.
- Periods and the 1-minute break for DE bouts (§8.5).
- **Built:** at time with a tied score, priority is assigned at random and the bout goes one
  more minute (§5.2): starting overtime resets the clock to 1:00.

---

## 16. Cards

**Status:** Partial. Yellow and red cards are built; black cards and withdrawal
(chapter 17) are not.

**What it is:** the referee gives a fencer a card for a foul, from the referee
screen. Yellow is a warning, red gives the opponent a penalty touch, and black
excludes the fencer.

- **Built:** cards are scoring rows with a `kind` (§2.9). A yellow card is worth
  no touches; a red card is one touch for the carded fencer's opponent, stored
  with the opponent as `competitor_id` so the score sums need no change.
- **Built:** the referee screen gives a card from Yellow and Red buttons under each
  fencer's touch button while the bout is being scored. Each fencer's live cards
  show as small yellow or red swatches under their club. A card stops the bout
  clock (§15), goes through the scoring queue like a touch, and Undo takes it
  back.
- **Built:** a red card at match point decides the bout; the referee ends it as
  usual (§5.2).
- **Built:** a yellow card for a fencer who already has a live card in the bout
  (a yellow or a red) is turned into a red by the server: kind `yellow_red`, one
  touch to the opponent. It shows as a swatch split diagonally yellow and red, and
  in the history as "Yellow card (red)". Undoing the earlier card first means the
  next yellow is a warning again.
- A black card withdraws the fencer from the event (chapter 17).
- Cards stay in the bout's history and the audit trail (#17).

---

## 17. Withdrawal

**Status:** Out of scope. Issue: #185.

**What it is:** the referee or an admin marks a fencer as withdrawn when they leave
an event because of injury, a black card, or not showing up after check-in. The
pools and bracket then carry on without them.

- `competitors.withdrawn_at` marks the withdrawal. The referee screen gets a
  Withdraw action for each fencer, and the admin can do the same from the fencer
  list.
- **During pools:** every bout of theirs is annulled, fenced or not.
  `bouts.annulled_at` is set, the bout is left out of everyone's V, M, TS and TR,
  and the fencer leaves the overall ranking. An annulled bout keeps its status, and
  counts as finished for the stage-end check (§11.4).
- **During the DE:** their current bout ends with `end_reason = forfeit`, which
  this chapter adds to §9.2, and their opponent advances.
- Abandoning a bout mid-way (injury) is a forfeit plus a withdrawal.

---

## Appendix A. Domain model

### A.1 Entities

```mermaid
erDiagram
    users ||--o{ tournament_users : "has roles"
    tournaments ||--o{ tournament_users : staff
    users ||--o{ tournaments : created_by
    users |o--o{ competitors : "created by"
    tournaments ||--o{ events : ""
    tournaments |o--o{ competitors : ""
    tournaments ||--o{ bouts : ""
    events ||--o{ pool_stages : ""
    pool_stages ||--o{ pools : ""
    events ||--o{ competitors : "planned"
    events ||--o{ direct_eliminations : "event_id (no FK yet)"
    direct_eliminations ||--o{ direct_elimination_entries : "planned"
    competitors ||--o{ direct_elimination_entries : "planned"
    pools |o--o{ bouts : pool_id
    direct_eliminations |o--o{ bouts : "planned"
    users |o--o{ pools : referee_id
    users |o--o{ bouts : referee_id
    competitors ||--o{ bouts : competitor_1_id
    competitors ||--o{ bouts : competitor_2_id
    bouts ||--o{ scorings : "one row per touch"
```

Links labelled "planned" come from one competitor per event (§8.4) and the bracket
(§12.1). The generated diagram in the root README shows the current schema exactly.

| Entity | Meaning |
| --- | --- |
| **User** | a person with an account (organizer, referee) |
| **Tournament** | a dated competition with a join code, e.g. "Boston Fall Open" |
| **TournamentUser** | a user's staff role in one tournament |
| **Event** | one competition inside a tournament, e.g. "Y14 Men's Foil" |
| **Competitor** | a fencer entered in one event, with that weapon's rating, club, pool seed and check-in (one row per event is planned; today rows belong to a tournament) |
| **PoolStage** | the round-robin round of an event, one per event, with the maximum pool size |
| **Pool** | one group of fencers within a pool stage, with a referee and a strip. Its fencers are the competitors in its bouts |
| **DirectElimination** | the knockout round of an event, one per event. Its bouts form the tableau |
| **DirectEliminationEntry** | one fencer's place in a tableau, holding their tableau seed. The draw writes one for each fencer who made the cut and never recomputes them, and they are the only record of a bye (planned, §12.1) |
| **Bout** | one match between two competitors, in a pool, in a tableau, or free-standing |
| **Scoring** | one touch awarded in a bout. Undo marks it revoked, never deletes it |

All IDs are UUIDs except `scorings.id` (bigserial, so touches sort by insert order).

### A.2 Lifecycles

Every stateful entity moves forward only. Transitions are guarded in SQL
(`UPDATE … WHERE status IN (…)`), so two racing requests cannot both succeed; the
loser gets `409`. The one exception is result correction (§9.4), which amends an
ended bout without moving any status backwards.

| Entity | States | Transitions | Where |
| --- | --- | --- | --- |
| Tournament | `pending → active → ended` | `POST /tournaments/{id}/start`, `/complete` | Completed (§2.2); rules in §10.1 |
| Event | `upcoming → active → ended`, or `upcoming → cancelled` | derived from its stages; cancel by an admin | Partial: `active` and `ended` derived, cancel planned (§10.2) |
| PoolStage | `upcoming → active → ended` | `POST /pool-stages/{id}/start`, `/end`, `/confirm` (into `ended`) | Completed (§2.6); automatic in §11.4 |
| Pool | no status; `started_at`, `completed_at` | `POST /pools/{id}/start`, `/end` | Completed (§2.6); automatic in §11.4 |
| DirectElimination | `upcoming → active → ended` | `POST /direct-eliminations/{id}/start`, `/complete` | Completed (§2.7); completion in §12.4 |
| Bout | `upcoming → active → ended` | `POST /bouts/{id}/start`, `/end` | Completed (§2.8); result in §9.2 |

What each state allows:

- **Tournament**: name, visibility and start time are editable while `pending` or
  `active`. Bouts can only be created and started while `active`. `ended` freezes
  the tournament row (and its children once §8.6 ships).
- **Event / PoolStage**: editable and deletable only while `upcoming`.
- **DirectElimination**: `event_id` is editable until `ended`.
- **Bout**: editable only while `upcoming`. Starting a bout requires an active
  tournament and an assigned referee. Deletion rules are §8.3.

### A.3 Fencing terms

| Term | Meaning |
| --- | --- |
| Touch | a hit that scores one point |
| Strip | the fencing area (also called a piste). A pool fences on one strip, and each bout stores its strip in `location` |
| Pool | a group of about six or seven fencers who each fence everyone else once (a round robin), by default to 5 touches in 3 minutes |
| Pool bout order | the published bout sequence for each pool size, which keeps anyone from fencing twice in a row |
| V / D | a pool grid cell: `V5` is a victory with 5 touches scored, `D3` a defeat with 3 |
| Indicator | touches scored minus touches received; the pool tiebreak after win ratio |
| Direct elimination (DE) | the knockout round after pools, where the loser of each bout is out. By default bouts go to 15 touches |
| Tableau | the DE bracket. Rounds are named by the number of fencers in them: the table of 64, of 32, down to the final |
| Seed | a ranking position, 1 being the strongest. Boutline has two: the **pool seed** ranks by rating and deals fencers into pools (§11.2); the **tableau seed** ranks by pool results and places fencers in the bracket (§12.1) |
| Cut | the share of fencers eliminated after pools, e.g. only the top 80% advance |
| Bye | an empty bracket position. The fencer drawn against it advances without fencing. Byes go to the top seeds when the field isn't a power of two |
| Period | DE bouts are fenced in three 3-minute periods with a 1-minute break between them |
| Priority | at time with the score tied, one fencer is given priority at random and one more minute is fenced. The first touch wins; with no touch, the fencer with priority wins |
| Double touch | in épée only, both fencers hit at the same moment and both score |
| Rating | the USA Fencing classification per weapon: A (highest) to E, or U for unrated, followed by the year it was earned (`C24`) |
| Clubmates | fencers from the same club. Pool seeding keeps them apart where it can |
| Cards | penalties: yellow warns, red gives the opponent a touch, black excludes the fencer (chapter 16) |
| askFRED, USA Fencing, FIE | askFRED is the US site for tournament registration and results. USA Fencing is the US governing body and issues ratings. The FIE is the international federation, whose rules (e.g. o.68.2) Boutline follows |

---

## Appendix B. Cross-cutting

### B.1 API conventions
- Routes live under `/api/v1`, except `/healthcheck`. The OpenAPI spec is at
  `/openapi.json` and Swagger UI at `/docs`.
- Errors are RFC 9457 problem details. `400` invalid input from the service, `422`
  schema validation from Huma, `404` not found, `409` conflict or duplicate, and
  `500` with a generic message for anything else. Services return sentinels from
  `internal/errs`, the only place that maps an error to a status.
- Lists return `{data, total, limit, offset}`; `limit` defaults to 20 (max 100).
  The scoring history is the exception: always complete, never paginated. An
  `ids` filter (up to 100, e.g. a viewer's pinned items) returns every listed row,
  so its `limit` defaults to the number of ids rather than 20.
- Fuzzy search uses `pg_trgm` `word_similarity` on names and clubs. Terms shorter
  than 2 characters fall back to a prefix `ILIKE`.
- The frontend reaches the API at `/api/v1`, which `next.config.ts` proxies to the
  backend.

### B.2 Concurrency
Network code must survive retries and races:
- State transitions are conditional updates, as described in §A.2.
- Revoke and edit of a score are conditional on `revoked_at IS NULL`.
- No version columns, idempotency keys or transactions exist yet. Multi-step
  operations such as pool generation and DE advancement **must** run in one
  transaction.
- Derived transitions are checks of the form "are all the siblings done?": a pool
  ending when its last bout ends, a DE bout created when its feeders end, an
  event ending with its DE.
  - A conditional update can't protect them, because each request only writes its
    own bout. Two bouts ending at once can each see the other still active and
    both skip the transition, which stalls the parent for good.
  - So they lock the parent row first (§9.5).
- Inside a transaction, an expected duplicate uses `ON CONFLICT DO NOTHING`. A
  raised unique violation aborts everything before it in the transaction.

---

## Appendix C. Open questions

- Team events (relay scoring to 45) are in the form but have no model.
- Do spectators need accounts (to follow fencers across devices) or stay
  anonymous?
- Should ratings and rankings come from a USA Fencing lookup instead of import?
- Does the Pools tab show a start time per pool? If not, pools need no
  `start_time` of their own.
- What happens when a referee has to step away from a pool mid-way? Reassigning
  the pool's referee moves its upcoming bouts to the new one (§11.1), but an
  active bout keeps its referee, and only the assigned referee can score it
  (§7.2). Does the replacement take over the active bout too, and is a short
  break a temporary hand-off rather than a reassignment?
- Does withdrawing a fencer after the DE draw but before their first bout give
  the opponent a walkover bout, or a bye? (Chapter 17.)
- How is a tableau seed corrected after the draw? Either re-run the draw while no
  DE bout has started, or edit an entry and rebuild the first-round bouts it
  touches. (§12.1.)
