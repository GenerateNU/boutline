package tests

import (
	"net/http"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

// Lee holds an unstarted pool, an upcoming bout and an ended one; Rivera is running a bout.
func insertRemoveFixture(t *testing.T, db *gorm.DB) (tournamentID, poolID uuid.UUID) {
	t.Helper()

	tournamentID, eventID, stageID, poolID := uuid.New(), uuid.New(), uuid.New(), uuid.New()
	fencers := []uuid.UUID{uuid.New(), uuid.New()}

	t.Cleanup(func() {
		for _, sql := range []string{"DELETE FROM bouts WHERE tournament_id = ?", "DELETE FROM tournaments WHERE id = ?"} {
			if err := db.Exec(sql, tournamentID).Error; err != nil {
				t.Errorf("cleanup: %s: %v", sql, err)
			}
		}
	})

	exec := func(sql string, values ...any) {
		t.Helper()
		require.NoError(t, db.Exec(sql, values...).Error)
	}
	exec(`INSERT INTO tournaments (id, name, visibility, code, status, created_by, created_at, updated_at)
		VALUES (?, 'Remove Fixture', 'private', ?, 'active', ?, now(), now())`,
		tournamentID, tournamentID.String()[:8], alexMorgan)
	for _, member := range []struct{ id, role string }{{alexMorgan, "admin"}, {jordanLee, "referee"}, {samRivera, "referee"}} {
		exec(`INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at)
			VALUES (?, ?, ?, now(), now())`, member.id, tournamentID, member.role)
	}
	exec(`INSERT INTO events (id, tournament_id, name, status, created_at, updated_at)
		VALUES (?, ?, 'Remove Fixture Foil', 'active', now(), now())`, eventID, tournamentID)
	for i, id := range fencers {
		exec(`INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, gender, birthdate, division, created_at, updated_at)
			VALUES (?, ?, ?, 'Fencer', ?, 'O', '2000-01-01', 'Massachusetts', now(), now())`,
			id, eventID, tournamentID, []string{"One", "Two"}[i])
	}
	exec(`INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, created_at, updated_at)
		VALUES (?, ?, 4, 'upcoming', now(), now())`, stageID, eventID)
	exec(`INSERT INTO pools (id, pool_stage_id, number, referee_id, created_at, updated_at)
		VALUES (?, ?, 1, ?, now(), now())`, poolID, stageID, jordanLee)
	for slot, bout := range []struct{ status, referee string }{{"upcoming", jordanLee}, {"ended", jordanLee}, {"active", samRivera}} {
		exec(`INSERT INTO bouts (tournament_id, points_to_win, status, competitor_1_id, competitor_2_id, pool_id, slot, referee_id, created_at, updated_at)
			VALUES (?, 5, ?, ?, ?, ?, ?, ?, now(), now())`,
			tournamentID, bout.status, fencers[0], fencers[1], poolID, slot+1, bout.referee)
	}

	return tournamentID, poolID
}

func TestRemoveRefereeClearsWhatTheyHeldAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	tournamentID, poolID := insertRemoveFixture(t, db)
	remove := func(userID string) *testkit.IntegrationTestBuilder {
		return testkit.New(t).Request(testkit.Request{
			App:     app,
			Route:   "/api/v1/tournaments/" + tournamentID.String() + "/users/" + userID,
			Method:  testkit.DELETE,
			Headers: authHeaders(t, uuid.MustParse(alexMorgan)),
		})
	}
	refereeOf := func(sql string, args ...any) []string {
		var ids []string
		require.NoError(t, db.Raw(sql, args...).Scan(&ids).Error)
		return ids
	}
	onStaff := func(userID string) bool {
		var count int64
		require.NoError(t, db.Table("tournament_users").
			Where("tournament_id = ? AND user_id = ?", tournamentID, userID).Count(&count).Error)
		return count == 1
	}

	remove(samRivera).AssertStatus(http.StatusConflict)
	assert.True(t, onStaff(samRivera), "an occupied referee stays on the staff")

	remove(jordanLee).AssertStatus(http.StatusNoContent)
	assert.False(t, onStaff(jordanLee))
	assert.Equal(t, []string{""}, refereeOf("SELECT COALESCE(referee_id::text, '') FROM pools WHERE id = ?", poolID))
	assert.Equal(t,
		[]string{"upcoming:", "ended:" + jordanLee, "active:" + samRivera},
		refereeOf("SELECT status || ':' || COALESCE(referee_id::text, '') FROM bouts WHERE tournament_id = ? ORDER BY slot", tournamentID))
}
