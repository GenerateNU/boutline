package tests

import (
	"net/http"
	"sync"
	"testing"
	"time"

	"boutline/internal/tests/testkit"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

type startFixture struct {
	eventID, stageID, deID uuid.UUID
}

// insertStartFixture builds an active tournament Alex runs with one upcoming event
// that has an upcoming direct elimination and, when withStage is set, an upcoming
// pool stage holding one pool.
func insertStartFixture(t *testing.T, db *gorm.DB, withStage bool) startFixture {
	t.Helper()

	tournamentID := uuid.New()
	f := startFixture{eventID: uuid.New(), stageID: uuid.New(), deID: uuid.New()}

	// The direct elimination has no foreign key to its event, so deleting the
	// tournament would leave it behind.
	t.Cleanup(func() {
		for _, cleanup := range []struct{ sql, id string }{
			{"DELETE FROM direct_eliminations WHERE id = ?", f.deID.String()},
			{"DELETE FROM tournaments WHERE id = ?", tournamentID.String()},
		} {
			if err := db.Exec(cleanup.sql, cleanup.id).Error; err != nil {
				t.Errorf("cleanup: %s: %v", cleanup.sql, err)
			}
		}
	})

	exec := func(sql string, values ...any) {
		t.Helper()
		require.NoError(t, db.Exec(sql, values...).Error)
	}
	// An active tournament with Alex as its admin.
	exec(`INSERT INTO tournaments (id, name, visibility, code, status, created_by, created_at, updated_at)
		VALUES (?, 'Start Fixture', 'private', ?, 'active', ?, now(), now())`,
		tournamentID, tournamentID.String()[:8], alexMorgan)
	exec(`INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at)
		VALUES (?, ?, 'admin', now(), now())`, alexMorgan, tournamentID)
	// An upcoming event scheduled for tomorrow.
	exec(`INSERT INTO events (id, tournament_id, name, status, start_time, created_at, updated_at)
		VALUES (?, ?, 'Start Fixture Épée', 'upcoming', now() + interval '1 day', now(), now())`,
		f.eventID, tournamentID)
	if withStage {
		// An upcoming pool stage with a single pool, the minimum a start needs.
		exec(`INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, created_at, updated_at)
			VALUES (?, ?, 4, 'upcoming', now(), now())`, f.stageID, f.eventID)
		exec(`INSERT INTO pools (id, pool_stage_id, number, created_at, updated_at)
			VALUES (?, ?, 1, now(), now())`, uuid.New(), f.stageID)
	}
	// An upcoming direct elimination for the event.
	exec(`INSERT INTO direct_eliminations (id, status, event_id, created_at, updated_at)
		VALUES (?, 'upcoming', ?, now(), now())`, f.deID, f.eventID)

	return f
}

func parseStartedAt(t *testing.T, body map[string]any) time.Time {
	t.Helper()

	raw, ok := body["started_at"].(string)
	require.True(t, ok, "started_at is not a string: %v", body)
	parsed, err := time.Parse(time.RFC3339Nano, raw)
	require.NoError(t, err)

	return parsed
}

func TestStartingFirstRoundActivatesEventAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)

	startStage := func(f startFixture) string { return "/api/v1/pool-stages/" + f.stageID.String() + "/start" }
	startDE := func(f startFixture) string { return "/api/v1/direct-eliminations/" + f.deID.String() + "/start" }
	eventRoute := func(f startFixture) string { return "/api/v1/events/" + f.eventID.String() }

	tests := []struct {
		name      string
		withStage bool
		run       func(t *testing.T, f startFixture)
	}{
		{
			name: "starting the pool stage activates the event with the stage's started_at", withStage: true,
			run: func(t *testing.T, f startFixture) {
				stage := send(t, app, testkit.POST, startStage(f), map[string]any{}, http.StatusOK)
				event := send(t, app, testkit.GET, eventRoute(f), nil, http.StatusOK)

				assert.Equal(t, "active", event["status"])
				assert.True(t, parseStartedAt(t, stage).Equal(parseStartedAt(t, event)))
			},
		},
		{
			name: "starting the pool stage again conflicts and keeps the event's started_at", withStage: true,
			run: func(t *testing.T, f startFixture) {
				send(t, app, testkit.POST, startStage(f), map[string]any{}, http.StatusOK)
				before := send(t, app, testkit.GET, eventRoute(f), nil, http.StatusOK)

				send(t, app, testkit.POST, startStage(f), map[string]any{}, http.StatusConflict)
				after := send(t, app, testkit.GET, eventRoute(f), nil, http.StatusOK)

				assert.True(t, parseStartedAt(t, before).Equal(parseStartedAt(t, after)))
			},
		},
		{
			name: "starting the direct elimination later keeps the pool stage's started_at", withStage: true,
			run: func(t *testing.T, f startFixture) {
				stage := send(t, app, testkit.POST, startStage(f), map[string]any{}, http.StatusOK)

				send(t, app, testkit.POST, startDE(f), map[string]any{}, http.StatusOK)
				event := send(t, app, testkit.GET, eventRoute(f), nil, http.StatusOK)

				assert.True(t, parseStartedAt(t, stage).Equal(parseStartedAt(t, event)))
			},
		},
		{
			name: "an active event can no longer be edited", withStage: true,
			run: func(t *testing.T, f startFixture) {
				send(t, app, testkit.POST, startStage(f), map[string]any{}, http.StatusOK)

				send(t, app, testkit.PATCH, eventRoute(f), map[string]any{"name": "Renamed"}, http.StatusConflict)
			},
		},
		{
			name: "starting the direct elimination of an event with no pool stage activates it",
			run: func(t *testing.T, f startFixture) {
				de := send(t, app, testkit.POST, startDE(f), map[string]any{}, http.StatusOK)
				event := send(t, app, testkit.GET, eventRoute(f), nil, http.StatusOK)

				assert.Equal(t, "active", event["status"])
				assert.True(t, parseStartedAt(t, de).Equal(parseStartedAt(t, event)))
			},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			tt.run(t, insertStartFixture(t, db, tt.withStage))
		})
	}
}

// Both starts race to flip the same upcoming event; whichever commits first sets
// its started_at and the other must leave it alone.
func TestConcurrentStartsAgreeOnEventStartedAtAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	f := insertStartFixture(t, db, true)

	var stage, de map[string]any
	var wg sync.WaitGroup
	wg.Go(func() {
		stage = sendConcurrent(t, app, "/api/v1/pool-stages/"+f.stageID.String()+"/start")
	})
	wg.Go(func() {
		de = sendConcurrent(t, app, "/api/v1/direct-eliminations/"+f.deID.String()+"/start")
	})
	wg.Wait()
	require.NotNil(t, stage)
	require.NotNil(t, de)

	event := send(t, app, testkit.GET, "/api/v1/events/"+f.eventID.String(), nil, http.StatusOK)
	eventStart := parseStartedAt(t, event)
	matchesStage := eventStart.Equal(parseStartedAt(t, stage))
	matchesDE := eventStart.Equal(parseStartedAt(t, de))
	assert.True(t, matchesStage || matchesDE,
		"event started_at %v matches neither stage %v nor direct elimination %v",
		eventStart, stage["started_at"], de["started_at"])
}

// sendConcurrent posts a start as Alex; it only asserts, since require's FailNow
// must not run in a goroutine.
func sendConcurrent(t *testing.T, app *fiber.App, route string) map[string]any {
	t.Helper()

	result := testkit.New(t).
		Request(testkit.Request{
			App: app, Route: route, Method: testkit.POST, Body: map[string]any{},
			Headers: authHeaders(t, uuid.MustParse(alexMorgan)),
		})
	result.AssertStatus(http.StatusOK)

	return result.GetBody()
}
