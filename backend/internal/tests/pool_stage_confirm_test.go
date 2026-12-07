package tests

import (
	"fmt"
	"net/http"
	"sync"
	"testing"
	"time"

	"boutline/internal/features/bout"
	"boutline/internal/tests/testkit"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

var confirmBase = time.Date(2030, 1, 1, 10, 0, 0, 0, time.UTC)

type confirmFixture struct {
	stageID uuid.UUID
	poolIDs [2]uuid.UUID
	boutIDs [4]uuid.UUID
	// poolOneStart is set before the confirm and must survive it.
	poolOneStart time.Time
}

type confirmTimes struct {
	Status      string
	StartedAt   *time.Time
	CompletedAt *time.Time
}

// insertConfirmFixture builds an upcoming stage with two pools of two ended bouts at fixed times.
func insertConfirmFixture(t *testing.T, db *gorm.DB) confirmFixture {
	t.Helper()

	tournamentID, eventID := uuid.New(), uuid.New()
	fixture := confirmFixture{
		stageID:      uuid.New(),
		poolIDs:      [2]uuid.UUID{uuid.New(), uuid.New()},
		poolOneStart: confirmBase.Add(-time.Hour),
	}
	competitorIDs := []uuid.UUID{uuid.New(), uuid.New(), uuid.New()}

	t.Cleanup(func() {
		for _, cleanup := range []string{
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
		VALUES (?, 'Confirm Fixture', 'private', ?, 'active', ?, now(), now())`,
		tournamentID, tournamentID.String()[:8], alexMorgan)
	exec(`INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at)
		VALUES (?, ?, 'admin', now(), now())`, alexMorgan, tournamentID)
	exec(`INSERT INTO events (id, tournament_id, name, status, created_at, updated_at)
		VALUES (?, ?, 'Confirm Fixture Épée', 'active', now(), now())`, eventID, tournamentID)
	for i, id := range competitorIDs {
		exec(`INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, gender, birthdate, division, created_at, updated_at)
			VALUES (?, ?, ?, 'Fencer', ?, 'O', '2000-01-01', 'Massachusetts', now(), now())`,
			id, eventID, tournamentID, fmt.Sprintf("Confirm %d", i+1))
	}
	exec(`INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, created_at, updated_at)
		VALUES (?, ?, 4, 'upcoming', now(), now())`, fixture.stageID, eventID)
	exec(`INSERT INTO pools (id, pool_stage_id, number, started_at, created_at, updated_at)
		VALUES (?, ?, 1, ?, now(), now())`, fixture.poolIDs[0], fixture.stageID, fixture.poolOneStart)
	exec(`INSERT INTO pools (id, pool_stage_id, number, created_at, updated_at)
		VALUES (?, ?, 2, now(), now())`, fixture.poolIDs[1], fixture.stageID)

	pairs := [][2]int{{0, 1}, {1, 2}}
	for i := range fixture.boutIDs {
		fixture.boutIDs[i] = uuid.New()
		start := confirmBase.Add(time.Duration(i) * 10 * time.Minute)
		pair := pairs[i%2]
		exec(`INSERT INTO bouts (id, tournament_id, points_to_win, status, competitor_1_id, competitor_2_id, pool_id, slot, started_at, completed_at, created_at, updated_at)
			VALUES (?, ?, 5, 'ended', ?, ?, ?, ?, ?, ?, now(), now())`,
			fixture.boutIDs[i], tournamentID, competitorIDs[pair[0]], competitorIDs[pair[1]],
			fixture.poolIDs[i/2], i%2+1, start, start.Add(5*time.Minute))
	}

	return fixture
}

func confirmPoolTimes(t *testing.T, db *gorm.DB, poolID uuid.UUID) confirmTimes {
	t.Helper()

	var times confirmTimes
	require.NoError(t, db.Raw("SELECT started_at, completed_at FROM pools WHERE id = ?", poolID).Scan(&times).Error)

	return times
}

func confirmStageTimes(t *testing.T, db *gorm.DB, stageID uuid.UUID) confirmTimes {
	t.Helper()

	var times confirmTimes
	require.NoError(t, db.Raw("SELECT status, started_at, completed_at FROM pool_stages WHERE id = ?", stageID).Scan(&times).Error)

	return times
}

func confirmStage(t *testing.T, app *fiber.App, stageID uuid.UUID, wantStatus int) map[string]any {
	t.Helper()

	return send(t, app, testkit.POST, "/api/v1/pool-stages/"+stageID.String()+"/confirm", nil, wantStatus)
}

// The stamping SQL and the row lock can't be exercised by the fakes.
func TestConfirmPoolStageStampsTimesAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	fixture := insertConfirmFixture(t, db)

	body := confirmStage(t, app, fixture.stageID, http.StatusOK)
	assert.Equal(t, "ended", body["status"])

	wantEnd := confirmBase.Add(35 * time.Minute)
	pool1 := confirmPoolTimes(t, db, fixture.poolIDs[0])
	assert.True(t, fixture.poolOneStart.Equal(*pool1.StartedAt), "pool 1 start changed: %v", pool1.StartedAt)
	assert.True(t, confirmBase.Add(15*time.Minute).Equal(*pool1.CompletedAt), "pool 1 end: %v", pool1.CompletedAt)

	pool2 := confirmPoolTimes(t, db, fixture.poolIDs[1])
	assert.True(t, confirmBase.Add(20*time.Minute).Equal(*pool2.StartedAt), "pool 2 start: %v", pool2.StartedAt)
	assert.True(t, wantEnd.Equal(*pool2.CompletedAt), "pool 2 end: %v", pool2.CompletedAt)

	stage := confirmStageTimes(t, db, fixture.stageID)
	assert.Equal(t, "ended", stage.Status)
	assert.True(t, fixture.poolOneStart.Equal(*stage.StartedAt), "stage start: %v", stage.StartedAt)
	assert.True(t, wantEnd.Equal(*stage.CompletedAt), "stage end: %v", stage.CompletedAt)
}

func TestConfirmPoolStageRefusalsWriteNothing(t *testing.T) {
	tests := []struct {
		name       string
		prepare    func(t *testing.T, db *gorm.DB, f confirmFixture)
		wantDetail string
		poolsKept  bool
	}{
		{
			name: "open bout",
			prepare: func(t *testing.T, db *gorm.DB, f confirmFixture) {
				require.NoError(t, db.Exec("UPDATE bouts SET status = 'active' WHERE id = ?", f.boutIDs[3]).Error)
			},
			wantDetail: "every bout must end before the pool results can be confirmed",
			poolsKept:  true,
		},
		{
			name: "pool without bouts",
			prepare: func(t *testing.T, db *gorm.DB, f confirmFixture) {
				require.NoError(t, db.Exec("DELETE FROM bouts WHERE pool_id = ?", f.poolIDs[1]).Error)
			},
			wantDetail: "every pool needs at least one bout before its results can be confirmed",
			poolsKept:  true,
		},
		{
			name: "no pools",
			prepare: func(t *testing.T, db *gorm.DB, f confirmFixture) {
				require.NoError(t, db.Exec("DELETE FROM bouts WHERE pool_id IN ?", f.poolIDs[:]).Error)
				require.NoError(t, db.Exec("DELETE FROM pools WHERE pool_stage_id = ?", f.stageID).Error)
			},
			wantDetail: "a pool stage needs at least one pool before its results can be confirmed",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			app, _, db := testkit.GetDBAndCacheTestApp(t)
			fixture := insertConfirmFixture(t, db)
			tt.prepare(t, db, fixture)

			body := confirmStage(t, app, fixture.stageID, http.StatusConflict)
			assert.Equal(t, tt.wantDetail, body["detail"])

			stage := confirmStageTimes(t, db, fixture.stageID)
			assert.Equal(t, "upcoming", stage.Status)
			assert.Nil(t, stage.StartedAt)
			assert.Nil(t, stage.CompletedAt)
			if tt.poolsKept {
				pool1 := confirmPoolTimes(t, db, fixture.poolIDs[0])
				assert.True(t, fixture.poolOneStart.Equal(*pool1.StartedAt), "pool 1 start changed: %v", pool1.StartedAt)
				assert.Nil(t, pool1.CompletedAt)
				pool2 := confirmPoolTimes(t, db, fixture.poolIDs[1])
				assert.Nil(t, pool2.StartedAt)
				assert.Nil(t, pool2.CompletedAt)
			}
		})
	}
}

// Pool 2's bouts only have completed_at, and the stage is already active with a start.
func TestConfirmPoolStageStampsFromCompletedOnlyBouts(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	fixture := insertConfirmFixture(t, db)
	stageStart := confirmBase.Add(-2 * time.Hour)
	require.NoError(t, db.Exec("UPDATE pool_stages SET status = 'active', started_at = ? WHERE id = ?",
		stageStart, fixture.stageID).Error)
	require.NoError(t, db.Exec("UPDATE bouts SET started_at = NULL WHERE pool_id = ?", fixture.poolIDs[1]).Error)

	confirmStage(t, app, fixture.stageID, http.StatusOK)

	pool2 := confirmPoolTimes(t, db, fixture.poolIDs[1])
	assert.True(t, confirmBase.Add(25*time.Minute).Equal(*pool2.StartedAt), "pool 2 start: %v", pool2.StartedAt)
	assert.True(t, confirmBase.Add(35*time.Minute).Equal(*pool2.CompletedAt), "pool 2 end: %v", pool2.CompletedAt)

	stage := confirmStageTimes(t, db, fixture.stageID)
	assert.Equal(t, "ended", stage.Status)
	assert.True(t, stageStart.Equal(*stage.StartedAt), "stage start: %v", stage.StartedAt)
	assert.True(t, pool2.CompletedAt.Equal(*stage.CompletedAt), "stage end: %v", stage.CompletedAt)
}

func TestConfirmPoolStageTwiceKeepsTheFirstEnd(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	fixture := insertConfirmFixture(t, db)

	first := confirmStage(t, app, fixture.stageID, http.StatusOK)
	second := confirmStage(t, app, fixture.stageID, http.StatusOK)

	assert.Equal(t, first["completed_at"], second["completed_at"])
	assert.Equal(t, "ended", second["status"])
}

func TestConcurrentConfirmsAllSucceedWithOneEnd(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	fixture := insertConfirmFixture(t, db)

	const callers = 5
	ends := make([]string, callers)
	start := make(chan struct{})
	var wg sync.WaitGroup
	for i := range callers {
		wg.Go(func() {
			<-start
			body := confirmStage(t, app, fixture.stageID, http.StatusOK)
			ends[i], _ = body["completed_at"].(string)
		})
	}
	close(start)
	wg.Wait()

	for i := range callers {
		assert.NotEmpty(t, ends[i])
		assert.Equal(t, ends[0], ends[i])
	}
}

// Without the wait, a confirm could miss a pool's last bout being deleted.
func TestPoolBoutDeleteWaitsForConfirmLock(t *testing.T) {
	_, _, db := testkit.GetDBAndCacheTestApp(t)
	fixture := insertConfirmFixture(t, db)

	lock := db.Begin()
	require.NoError(t, lock.Error)
	t.Cleanup(func() { lock.Rollback() })
	require.NoError(t, lock.Exec("SELECT 1 FROM pool_stages WHERE id = ? FOR UPDATE", fixture.stageID).Error)

	deleted := make(chan error, 1)
	go func() {
		deleted <- bout.NewBoutRepository(db).DeleteBoutByID(t.Context(), fixture.boutIDs[3])
	}()

	select {
	case err := <-deleted:
		t.Fatalf("delete finished while the stage was locked: %v", err)
	case <-time.After(200 * time.Millisecond):
	}

	require.NoError(t, lock.Commit().Error)
	require.NoError(t, <-deleted)
}

func TestPoolBoutDeleteRefusedAfterConfirm(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	fixture := insertConfirmFixture(t, db)

	confirmStage(t, app, fixture.stageID, http.StatusOK)
	body := send(t, app, testkit.DELETE, "/api/v1/bouts/"+fixture.boutIDs[3].String(), nil, http.StatusConflict)

	assert.Contains(t, body["detail"], "pool results are confirmed")
	var count int64
	require.NoError(t, db.Raw("SELECT count(*) FROM bouts WHERE id = ?", fixture.boutIDs[3]).Scan(&count).Error)
	assert.Equal(t, int64(1), count)
}
