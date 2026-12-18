# boutline backend

Go + Fiber API, following the layered architecture used across Generate projects
(see `.claude/rules/backend.md` for the conventions).

## Running

The whole dev stack — the image from `./Dockerfile` plus Postgres — comes up
with one command:

```sh
make dev-up      # build and start api + db, detached
make dev-logs    # follow the api container
make dev-psql    # psql into the db container
make dev-down    # stop, keep the data
make dev-reset   # stop and drop the database volume
```

The database port is not published, so a Postgres already running on `:5432`
does not clash. Against your own Postgres, run the server directly instead:

```sh
make run      # go run cmd/main.go
make build    # compile to ./boutline
```

Either way the server listens on `:8000` and needs a reachable database — it
pings on startup and exits if there is none. `make dev-up` applies migrations
before the api container starts, so a fresh volume comes up with the schema
already in place. Every route, healthcheck included, is a Huma operation, so the
generated spec is at `/openapi.json` and Swagger UI at `/docs`.

## Checks

```sh
make test              # go test ./... -race
make test-unit         # everything except internal/tests
make test-integration  # internal/tests only
make test-integration-db  # internal/tests against a real, seeded Postgres — run dev-up and dev-seed first
make test-cover        # every package, with a coverage summary
make vet
make lint              # golangci-lint
make format            # gofmt -s -w .
make format-check      # fails instead of rewriting; what CI runs
make tidy-check        # fails if go.mod/go.sum are not tidy
make vuln              # govulncheck
```

One package at a time, optionally one test, with verbose output:

```sh
make test-pkg PKG=./internal/features/health/test
make test-pkg PKG=./internal/config RUN=TestLoadAppConfig
```

## Migrations

Atlas owns the schema and the gorm models own Atlas. `cmd/atlasloader` prints
the DDL for every registered model, and `atlas migrate diff` writes whatever is
missing from `./migrations` as the next versioned file.

```sh
make migrate-new NAME=create_examples  # write the next migration
make migrate-status                    # what the dev database has applied
make migrate-apply                     # apply out of band; dev-up already does
make schema-diagram                    # redraw the root README's ER diagram
```

Adding or changing a model goes:

1. edit the model, and add it to the `Load` call in `cmd/atlasloader/main.go`
   if the feature is new — a model Atlas cannot see is a table that never gets
   migrated
2. `make migrate-new NAME=what_changed`
3. read the generated SQL; it is an ordinary file, so correct it if the diff is
   not what you meant
4. `make schema-diagram` to redraw the README's ER diagram; CI fails without it
5. `make dev-up`

`make migrate-new` needs the Atlas CLI (`brew install ariga/tap/atlas`) and
Docker: Atlas starts a throwaway Postgres to normalise the schema before
diffing, configured as `dev` in `atlas.hcl`. That throwaway Postgres is built
from `atlas/dev-db` rather than the stock image, because `migrations/20261012020658_enable_fuzzy_search.sql`
added a `pg_trgm`-based index gorm can't declare, and Atlas Community won't
let the desired-state schema declare the extension itself — `atlas/dev-db`
pre-installs it into `template1` instead, which `make migrate-new` builds
automatically. Migrations are committed, and `migrations/atlas.sum` is a
checksum over the directory — if you hand-edit a file, re-sign it with `atlas
migrate hash`.

Run `make lint` and `make test` before opening a PR, or `make be-check` from
the repo root for everything [Backend CI](../.github/workflows/backend-ci.yml)
gates on. CI additionally builds the Docker image and re-diffs the models against
`./migrations` so a model change without a migration cannot merge.

## Seed data

```sh
make dev-seed    # or `make db-seed` from the repo root
```

loads `seeds/seed.sql` into the dev database: a season of 33 tournaments, from
drafts to finished results. Fall Open is mid-day, with a sabre event in its
tableau, an épée event mid-pools and a foil event still to start; Harbor
Cup has just started, its two pools drawn and every bout still upcoming, so a
referee can score from the first touch; "Demo · Not started · DMQ7K2" is a private
tournament (code `DMQ7K2`, Alex Morgan admin, Jordan Lee referee) with one upcoming
Men's Épée event, for the demo scenarios; Summer Invitational has ended with its
results; the rest are upcoming. Each step
follows from the last, so a drawn tableau always has finished pools behind it. Every seeded account's
password is `password123`. Every row has a fixed id and conflicts are skipped,
so rerunning it changes nothing; `make dev-reset` first for a clean set, and
after any change to the seed. Run it
after `make dev-up`, since it needs the current schema. A new table or a new
`NOT NULL` column needs rows or a value added here: CI seeds a freshly
migrated database twice and fails if any table is left empty or the second
run inserts anything.

## Configuration

Every value except `JWT_SECRET` and `APP_ALLOWED_ORIGINS` has a default, and with
`APP_ENVIRONMENT=dev` (which `make run` and `make dev-up` set) those two fall back
to a built-in secret and `*`, so the server runs locally with nothing else set. Override by exporting
these variables:

| Variable              | Default    | Purpose                             |
| --------------------- | ---------- | ----------------------------------- |
| `APP_NAME`            | `boutline` | Server header and Fiber app name    |
| `APP_VERSION`         | `dev`      | Reported by `/healthcheck`          |
| `APP_PORT`            | `8000`     | Listen port                         |
| `APP_ALLOWED_ORIGINS` | `*` in `dev` only | CORS allow-list, comma-separated; required outside `dev` |
| `APP_AUTH_RATE_LIMIT_PER_MINUTE` | `10` | Failed login/signup attempts per email per minute |
| `APP_ENVIRONMENT`     | `dev`      | Environment label                   |
| `DEMO_TOOLS_ENABLED`  | `false`    | Registers the `/api/v1/demo` routes |

| Variable               | Default     | Purpose                          |
| ---------------------- | ----------- | -------------------------------- |
| `DB_HOST`              | `localhost` | Postgres host                    |
| `DB_PORT`              | `5432`      | Postgres port                    |
| `DB_NAME`              | `boutline`  | Database name                    |
| `DB_USER`              | `postgres`  | Role to connect as               |
| `DB_PASSWORD`          | `postgres`  | Password for that role           |
| `DB_SSL_MODE`          | `disable`   | libpq sslmode                    |
| `DB_MAX_OPEN_CONNS`    | `25`        | Pool ceiling                     |
| `DB_MAX_IDLE_CONNS`    | `5`         | Idle connections kept open       |
| `DB_CONN_MAX_LIFETIME` | `1h`        | Recycle age, any Go duration     |

| Variable         | Default     | Purpose                              |
| ---------------- | ----------- | ------------------------------------- |
| `REDIS_HOST`     | `localhost` | Redis host                            |
| `REDIS_PORT`     | `6379`      | Redis port                            |
| `REDIS_PASSWORD` | (empty)     | Password, if the server requires one  |
| `REDIS_DB`       | `0`         | Logical database index                |

| Variable     | Default                | Purpose                              |
| ------------ | ---------------------- | ------------------------------------ |
| `JWT_SECRET` | built-in in `dev` only | Signs auth tokens, at least 32 bytes |

| Variable             | Default                                             | Purpose                                                                                           |
| -------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `GEOAPIFY_API_KEY`   | (empty)                                              | Geoapify free-tier API key — sign up at Geoapify to get one. Required unless `APP_ENVIRONMENT` is `dev` or `test`, where an embedded test fixture is used instead |
| `GEOAPIFY_BASE_URL`  | `https://api.geoapify.com/v1/geocode/autocomplete`   | Geocoding autocomplete endpoint                                                                    |
| `GEOCODING_TIMEOUT`  | `3s`                                                 | Request timeout, any Go duration                                                                   |

Unless `APP_ENVIRONMENT` is explicitly `dev`, the server refuses to start
without its own `JWT_SECRET` and an `APP_ALLOWED_ORIGINS` list (unset does not
count as dev, the built-in secret is rejected, and a `*` origin is rejected). Generate one per environment with `openssl rand -hex 32`.

Config is loaded and validated once at startup in `internal/config`; nothing
below `main` reads the environment directly.

## Auth

`POST /api/v1/auth/signup` and `POST /api/v1/auth/login` return
`{token, user}`. The token is an HS256 JWT signed with `JWT_SECRET`, valid for
24 hours, and is sent back as `Authorization: Bearer <token>`. A wrong password
and an unknown email get the same 401, `email or password is incorrect`.

The auth middleware (`internal/server/middlewares/auth.go`) decides per
operation:

- `GET` and `HEAD` are public; every other method needs a token, so a new write
  route is protected even if nobody marks it.
- An operation's `Security` overrides that: `user.UserBearerSecurity()` protects
  a read (`listUsers`, `getUserByID`, which return emails), and an empty
  `[]map[string][]string{}` opens a write (`signup`, `login`).

A handler behind a token reads the caller with `session.UserIDFrom(ctx)`.

`PATCH` and `DELETE /api/v1/users/{id}` and `GET /api/v1/users/{id}/tournaments`
need a token and only work on the caller's own ID; another user's ID is a 403,
`you can only access your own account`.

Login and signup share a rate limiter (`middlewares/auth_rate_limit.go`) mounted
after CORS on those two paths. It counts failed attempts (status 400 or above) per
lowercased email from the JSON body, or per client IP when there is none, in a
one-minute window held in memory, so counts reset on deploy. Past
`APP_AUTH_RATE_LIMIT_PER_MINUTE` it returns a 429 problem with `Retry-After`.

The server also sets 30s read and write timeouts, a 120s idle timeout and a 4 MiB
body limit.
`internal/session` imports no feature, so any feature can read the caller without
an import cycle.

Every write that belongs to a tournament calls
`tournamentuser.RequireRole(ctx, memberships, tournamentID, role)` once it knows
the tournament. It returns 403 unless the caller holds that role there, and an
admin passes a referee check. Bout start and end and the scoring writes need
`referee`, and every other write needs `admin`. Creating a tournament is the only
write any signed-in user can make. The caller becomes the tournament's
`created_by` and its first admin in `tournament_users`; the request body can't
name someone else. The creator can't be demoted
or removed (409), so a tournament always keeps an admin.

Bout start and end and the scoring writes go through
`tournamentuser.RequireAssignedReferee` instead, which also requires the caller to
be the bout's `referee_id`. An admin passes its role check but referees only the bouts
they are assigned to.

## Layout

```
cmd/main.go                  config load, db connect, signals, graceful shutdown
cmd/atlasloader/             prints the gorm schema for Atlas to diff against
migrations/                  versioned SQL, generated, committed
atlas/dev-db/                Postgres image Atlas normalises the schema against (pg_trgm preinstalled)
atlas.hcl                    how Atlas finds the models and the migrations
internal/config/             one file per config group, validated on load
internal/database/           the gorm/postgres pool
internal/features/           one folder per feature, one file per layer
internal/server/app.go       builds the Fiber app, the Huma API, and the wiring
internal/server/middlewares/ cross-cutting concerns
internal/session/            the verified caller on the request context
internal/server/routers/     mounts each feature with one call
internal/utils/              shared helpers: the validator, uuid parsing, clamp
internal/errs/               the error vocabulary, Fiber's ErrorHandler, HumaError
internal/types/              RouteParams / ServiceParams
internal/tests/              integration and end-to-end tests
internal/tests/testkit/      request builder and assertions for those tests
```

A feature's file is created when the first real code needs it rather than as an
empty placeholder. `health` is the only feature so far and it stores nothing, so
there is no model and no repository in the tree today.

## Features

A feature is a folder under `internal/features`, one file per layer:

```
types.go       the Huma input/output structs — the wire format, nothing else
model.go       the gorm model and its domain types — no HTTP, no JSON
repository.go  queries only, gorm errors translated to errs sentinels
service.go     business logic, the layer routes.go registers with Huma
routes.go      builds repository -> service, registers the operations
test/          this feature's unit tests and the fakes they run against
```

Dependencies point one way: `routes -> service -> repository`, and nothing below
`service.go` knows it is serving HTTP. A full working copy of the template lives
on the `EXAMPLES` branch under `internal/features/example` — read it before
starting a new feature, and copy it rather than inventing a layout. Register the
new feature with one call in `internal/server/routers/routers.go`.

A feature with no state collapses the template — `internal/features/health`, the
only feature in this tree, is its types, a service, and its routes, since there
is nothing to store and nothing to decide.

Huma validates the request against the schema it builds from the struct tags in
`types.go`, so a bad body or query never reaches the service. Service errors
come back as `errs` sentinels and `errs.HumaError` is the single place that
turns them into status codes.

The chain a service builds on the way up (`create example: insert example: ...`)
is for the log only — a client reads the sentinel's own text, and an
unrecognised error reads `internal server error`. When the caller genuinely
needs to know why, say so explicitly:

```go
return nil, fmt.Errorf("create example: %w",
    errs.Public(fmt.Sprintf("an example named %q already exists", name), err))
```

Every route, healthcheck included, is a Huma operation, so error responses share
one shape (`{"title","status","detail"}`). The exception is the catch-all 404 for
an unrouted path, which Fiber still answers in `routers.go`.

Every exported name in a feature starts with the feature's own name —
`ExampleResponse`, `ExampleOutput`, `NewExampleService`, `HealthResponse`. Huma
keys its schema registry by the bare Go type name, so two features that both
declared a `Response` would panic at registration. Keep the prefix when you copy
the template.

A new feature's model also has to be added to the `Load` call in
`cmd/atlasloader/main.go`, or Atlas will never generate a migration for it. See
Migrations.

## Testing

| Kind                     | Lives in                         | Runs against                                 |
| ------------------------ | -------------------------------- | -------------------------------------------- |
| Feature unit tests       | `internal/features/<name>/test/` | that feature's layers over a fake repository  |
| Package-local unit tests | beside the code they cover       | that package (`internal/config/app_test.go`)  |
| Integration and e2e      | `internal/tests/`                | the whole app through the testkit             |

`internal/features/health/test/routes_test.go` is the shape of the first row: it
registers the service through `humatest` for real status codes and JSON, with no
database and no Fiber in the way. A feature with rules to test also tests them
directly, over a fake repository that enforces the same unique-key and not-found
semantics Postgres would, so the error paths are reachable without a database —
the `EXAMPLES` branch has both halves in `internal/features/example/test`
(`fakes.go`, `service_test.go`, `routes_test.go`). A feature test imports its own
package and nothing else from the server.

Integration tests live in `internal/tests` and drive the real app through the
testkit builder — `internal/tests/healthcheck_test.go` covers the healthcheck and
the catch-all 404 this way:

```go
testkit.New(t).
    Request(testkit.Request{
        App:    fakes.GetSharedTestApp(),
        Route:  "/healthcheck",
        Method: testkit.GET,
    }).
    AssertStatus(http.StatusOK).
    AssertField("status", "ok")
```

`fakes.GetSharedTestApp()` builds the same app as production — same middlewares,
routes, and error handler — from a fixed configuration, so tests do not depend
on the developer's shell. Add assertions to the builder as you need them.
