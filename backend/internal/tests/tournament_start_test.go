package tests

import (
	"net/http"
	"testing"
	"time"

	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

// insertStartFixture seeds a pending tournament Alex runs, with one event per entry
// of poolsPerEvent holding that many pools. It returns the tournament and each
// event's first pool (nil for an event with none).
func insertStartFixture(t *testing.T, db *gorm.DB, poolsPerEvent []int) (uuid.UUID, []*uuid.UUID) {
	t.Helper()

	tournamentID := uuid.New()
	t.Cleanup(func() {
		if err := db.Exec("DELETE FROM tournaments WHERE id = ?", tournamentID).Error; err != nil {
			t.Errorf("cleanup: %v", err)
		}
	})

	exec := func(sql string, values ...any) {
		t.Helper()
		require.NoError(t, db.Exec(sql, values...).Error)
	}
	exec(`INSERT INTO tournaments (id, name, visibility, code, status, created_by, created_at, updated_at)
		VALUES (?, 'Start Fixture', 'private', ?, 'pending', ?, now(), now())`,
		tournamentID, tournamentID.String()[:8], alexMorgan)
	exec(`INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at)
		VALUES (?, ?, 'admin', now(), now())`, alexMorgan, tournamentID)

	firstPools := make([]*uuid.UUID, len(poolsPerEvent))
	for i, pools := range poolsPerEvent {
		eventID, stageID := uuid.New(), uuid.New()
		exec(`INSERT INTO events (id, tournament_id, name, status, created_at, updated_at)
			VALUES (?, ?, ?, 'upcoming', now(), now())`, eventID, tournamentID, "Start Fixture Event "+string(rune('A'+i)))
		exec(`INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, created_at, updated_at)
			VALUES (?, ?, 4, 'upcoming', now(), now())`, stageID, eventID)
		for number := 1; number <= pools; number++ {
			poolID := uuid.New()
			if firstPools[i] == nil {
				firstPools[i] = &poolID
			}
			exec(`INSERT INTO pools (id, pool_stage_id, number, created_at, updated_at)
				VALUES (?, ?, ?, now(), now())`, poolID, stageID, number)
		}
	}

	return tournamentID, firstPools
}

type storedStart struct {
	Status    string
	IsStarted bool
}

func startedState(t *testing.T, db *gorm.DB, tournamentID uuid.UUID) storedStart {
	t.Helper()

	var stored storedStart
	require.NoError(t, db.Raw(`SELECT status, started_at IS NOT NULL AS is_started FROM tournaments WHERE id = ?`, tournamentID).
		Scan(&stored).Error)

	return stored
}

func TestStartTournamentNeedsPoolsAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	headers := authHeaders(t, uuid.MustParse(alexMorgan))

	tests := []struct {
		name          string
		poolsPerEvent []int
		wantStatus    int
		wantDetail    string
		wantState     storedStart
	}{
		{
			name:       "refuses a tournament with no events",
			wantStatus: http.StatusConflict,
			wantDetail: "a tournament needs at least one event before it can start",
			wantState:  storedStart{Status: "pending"},
		},
		{
			name:          "refuses when one event has no pool",
			poolsPerEvent: []int{1, 0},
			wantStatus:    http.StatusConflict,
			wantDetail:    "every event needs at least one pool before the tournament can start",
			wantState:     storedStart{Status: "pending"},
		},
		{
			name:          "starts when every event has a pool",
			poolsPerEvent: []int{1, 2},
			wantStatus:    http.StatusOK,
			wantState:     storedStart{Status: "active", IsStarted: true},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			tournamentID, _ := insertStartFixture(t, db, tt.poolsPerEvent)

			result := testkit.New(t).
				Request(testkit.Request{
					App: app, Route: "/api/v1/tournaments/" + tournamentID.String() + "/start",
					Method: testkit.POST, Headers: headers,
				}).
				AssertStatus(tt.wantStatus)
			if tt.wantDetail != "" {
				result.AssertField("detail", tt.wantDetail)
			}

			assert.Equal(t, tt.wantState, startedState(t, db, tournamentID))
		})
	}
}

// A pool delete that is still uncommitted when start runs must be waited for, not missed.
func TestStartTournamentWaitsForAPoolDeleteAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	headers := authHeaders(t, uuid.MustParse(alexMorgan))
	tournamentID, firstPools := insertStartFixture(t, db, []int{1, 1})

	tx := db.Begin()
	require.NoError(t, tx.Error)
	require.NoError(t, tx.Exec("DELETE FROM pools WHERE id = ?", *firstPools[1]).Error)

	type reply struct {
		status int
		err    error
	}
	done := make(chan reply, 1)
	go func() {
		status, err := postStatus(app, "/api/v1/tournaments/"+tournamentID.String()+"/start", headers, nil)
		done <- reply{status, err}
	}()

	time.Sleep(300 * time.Millisecond)
	// Returning before the commit would mean start never waited.
	select {
	case early := <-done:
		require.NoError(t, tx.Rollback().Error)
		t.Fatalf("start returned %d before the pool delete committed", early.status)
	default:
	}
	require.NoError(t, tx.Commit().Error)

	got := <-done
	require.NoError(t, got.err)
	assert.Equal(t, http.StatusConflict, got.status)
	assert.Equal(t, storedStart{Status: "pending"}, startedState(t, db, tournamentID))
}
