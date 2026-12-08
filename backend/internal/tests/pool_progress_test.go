package tests

import (
	"fmt"
	"net/http"
	"sync"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

type progressFixture struct {
	eventID uuid.UUID
	stageID uuid.UUID
	poolA   uuid.UUID
	poolB   uuid.UUID
	boutsA  []uuid.UUID
	boutB   uuid.UUID
}

// insertProgressFixture builds one stage with pool A (boutsInA bouts) and pool B (one bout), all
// refereed by Alex. An active stage comes with its event and pool A already started.
func insertProgressFixture(t *testing.T, db *gorm.DB, stageStatus, boutStatus string, boutsInA int) progressFixture {
	t.Helper()

	tournamentID := uuid.New()
	fixture := progressFixture{eventID: uuid.New(), stageID: uuid.New(), poolA: uuid.New(), poolB: uuid.New(), boutB: uuid.New()}
	competitorIDs := []uuid.UUID{uuid.New(), uuid.New(), uuid.New()}

	t.Cleanup(func() {
		for _, cleanup := range []string{
			"DELETE FROM scorings WHERE bout_id IN (SELECT id FROM bouts WHERE tournament_id = ?)",
			"DELETE FROM bouts WHERE tournament_id = ?",
			"DELETE FROM tournaments WHERE id = ?",
		} {
			if err := db.Exec(cleanup, tournamentID).Error; err != nil {
				t.Errorf("cleanup: %s: %v", cleanup, err)
			}
		}
	})

	exec := func(sql string, values ...any) {
		t.Helper()
		require.NoError(t, db.Exec(sql, values...).Error)
	}
	exec(`INSERT INTO tournaments (id, name, visibility, code, status, created_by, created_at, updated_at)
		VALUES (?, 'Progress Fixture', 'private', ?, 'active', ?, now(), now())`,
		tournamentID, tournamentID.String()[:8], alexMorgan)
	exec(`INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at)
		VALUES (?, ?, 'admin', now(), now())`, alexMorgan, tournamentID)
	active := stageStatus == "active"
	exec(`INSERT INTO events (id, tournament_id, name, status, started_at, created_at, updated_at)
		VALUES (?, ?, 'Progress Fixture Épée', CASE WHEN ? THEN 'active' ELSE 'upcoming' END, CASE WHEN ? THEN now() END, now(), now())`,
		fixture.eventID, tournamentID, active, active)
	for i, id := range competitorIDs {
		exec(`INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, gender, birthdate, division, created_at, updated_at)
			VALUES (?, ?, ?, 'Fencer', ?, 'O', '2000-01-01', 'Massachusetts', now(), now())`,
			id, fixture.eventID, tournamentID, fmt.Sprintf("Progress %d", i+1))
	}

	exec(`INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, started_at, created_at, updated_at)
		VALUES (?, ?, 4, ?, CASE WHEN ? THEN now() END, now(), now())`, fixture.stageID, fixture.eventID, stageStatus, active)
	exec(`INSERT INTO pools (id, pool_stage_id, number, started_at, created_at, updated_at)
		VALUES (?, ?, 1, CASE WHEN ? THEN now() END, now(), now())`, fixture.poolA, fixture.stageID, active)
	exec(`INSERT INTO pools (id, pool_stage_id, number, created_at, updated_at)
		VALUES (?, ?, 2, now(), now())`, fixture.poolB, fixture.stageID)

	insertBout := func(id, poolID uuid.UUID, slot int, first, second uuid.UUID, status string) {
		exec(`INSERT INTO bouts (id, tournament_id, points_to_win, status, competitor_1_id, competitor_2_id, pool_id, slot, referee_id, started_at, created_at, updated_at)
			VALUES (?, ?, 5, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'active' THEN now() END, now(), now())`,
			id, tournamentID, status, first, second, poolID, slot, alexMorgan, status)
	}
	pairs := [][2]int{{0, 1}, {1, 2}, {0, 2}}
	for i := range boutsInA {
		id := uuid.New()
		fixture.boutsA = append(fixture.boutsA, id)
		insertBout(id, fixture.poolA, i+1, competitorIDs[pairs[i][0]], competitorIDs[pairs[i][1]], boutStatus)
	}
	insertBout(fixture.boutB, fixture.poolB, 1, competitorIDs[0], competitorIDs[1], boutStatus)

	return fixture
}

func TestPoolStatusFollowsItsBoutsAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	fixture := insertProgressFixture(t, db, "upcoming", "upcoming", 2)
	stageRoute := "/api/v1/pool-stages/" + fixture.stageID.String()
	boutRoute := func(id uuid.UUID) string { return "/api/v1/bouts/" + id.String() }
	sheet := func(id uuid.UUID) map[string]any {
		return send(t, app, testkit.GET, "/api/v1/pool-sheets/"+id.String(), nil, http.StatusOK)
	}
	result := map[string]any{"competitor_1_score": 5, "competitor_2_score": 3}

	tests := []struct {
		name       string
		route      string
		body       any
		wantStatus int
		wantStage  string
		wantA      string
		wantB      string
	}{
		{"starting the first bout starts the pool and its stage", boutRoute(fixture.boutsA[0]) + "/start", nil, http.StatusOK, "active", "active", "upcoming"},
		{"ending a bout while another is open keeps the pool active", boutRoute(fixture.boutsA[0]) + "/end", nil, http.StatusOK, "active", "active", "upcoming"},
		{"a result ending the last bout ends the pool, not the stage", boutRoute(fixture.boutsA[1]) + "/result", result, http.StatusCreated, "active", "ended", "upcoming"},
		{"a result on a lone upcoming bout starts and ends its pool", boutRoute(fixture.boutB) + "/result", result, http.StatusCreated, "active", "ended", "ended"},
		{"confirming ends the stage", stageRoute + "/confirm", nil, http.StatusOK, "ended", "ended", "ended"},
	}

	var stageStartedAt any
	var poolATimes [2]any
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			send(t, app, testkit.POST, tt.route, tt.body, tt.wantStatus)

			stage := send(t, app, testkit.GET, stageRoute, nil, http.StatusOK)
			event := send(t, app, testkit.GET, "/api/v1/events/"+fixture.eventID.String(), nil, http.StatusOK)
			a, b := sheet(fixture.poolA), sheet(fixture.poolB)
			assert.Equal(t, "active", event["status"], "event status")
			assert.NotNil(t, event["started_at"], "event started_at")
			assert.Equal(t, tt.wantStage, stage["status"], "stage status")
			assert.Equal(t, tt.wantA, a["status"], "pool A status")
			assert.Equal(t, tt.wantB, b["status"], "pool B status")
			assert.NotNil(t, stage["started_at"], "stage started_at")
			assert.NotNil(t, a["started_at"], "pool A started_at")
			assert.Equal(t, tt.wantA == "ended", a["completed_at"] != nil, "pool A completed_at")
			assert.Equal(t, tt.wantB == "ended", b["completed_at"] != nil, "pool B completed_at")
			assert.Equal(t, tt.wantStage == "ended", stage["completed_at"] != nil, "stage completed_at")

			switch {
			case stageStartedAt == nil:
				stageStartedAt, poolATimes = stage["started_at"], [2]any{a["started_at"], a["completed_at"]}
			case tt.wantA == "ended" && poolATimes[1] == nil:
				poolATimes = [2]any{a["started_at"], a["completed_at"]}
			default:
				assert.Equal(t, stageStartedAt, stage["started_at"], "stage started_at moved")
				assert.Equal(t, poolATimes, [2]any{a["started_at"], a["completed_at"]}, "pool A times moved")
			}
		})
	}
}

func TestStartingAPoolStageStartsItsEventAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)

	tests := []struct {
		name       string
		boutStatus string
		action     string
		wantStage  string
	}{
		{"starting the stage by hand", "upcoming", "start", "active"},
		{"confirming a stage that never started", "ended", "confirm", "ended"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			fixture := insertProgressFixture(t, db, "upcoming", tt.boutStatus, 2)

			stage := send(t, app, testkit.POST, "/api/v1/pool-stages/"+fixture.stageID.String()+"/"+tt.action, nil, http.StatusOK)
			event := send(t, app, testkit.GET, "/api/v1/events/"+fixture.eventID.String(), nil, http.StatusOK)
			assert.Equal(t, tt.wantStage, stage["status"])
			assert.Equal(t, "active", event["status"])
			assert.Equal(t, stage["started_at"], event["started_at"])
		})
	}
}

// Ending the last three open bouts at once must still complete the pool.
func TestConcurrentLastBoutEndsCompleteThePoolAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	headers := authHeaders(t, uuid.MustParse(alexMorgan))

	for range 5 {
		fixture := insertProgressFixture(t, db, "active", "active", 3)

		var wg sync.WaitGroup
		statuses := make([]int, len(fixture.boutsA))
		errs := make([]error, len(fixture.boutsA))
		for i, id := range fixture.boutsA {
			wg.Add(1)
			go func() {
				defer wg.Done()
				statuses[i], errs[i] = postStatus(app, "/api/v1/bouts/"+id.String()+"/end", headers, map[string]any{})
			}()
		}
		wg.Wait()

		for _, err := range errs {
			require.NoError(t, err)
		}
		assert.Equal(t, []int{http.StatusOK, http.StatusOK, http.StatusOK}, statuses)

		pool := send(t, app, testkit.GET, "/api/v1/pool-sheets/"+fixture.poolA.String(), nil, http.StatusOK)
		assert.Equal(t, "ended", pool["status"])
		assert.NotNil(t, pool["completed_at"])
	}
}
