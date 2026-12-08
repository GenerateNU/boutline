package tests

import (
	"net/http"
	"testing"

	"boutline/internal/features/competitor"
	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

// Member numbers outside seeds/seed.sql; the batch create makes athlete rows for them.
const (
	batchTakenMemberNumber = "199000001"
	batchNewMemberNumber1  = "199000002"
	batchNewMemberNumber2  = "199000003"
)

type competitorBatchFixture struct {
	tournamentID, eventID uuid.UUID
	fenced, removable     uuid.UUID // A has fenced a bout against D; B has not
	checkInTarget         uuid.UUID
}

func insertCompetitorBatchFixture(t *testing.T, db *gorm.DB) competitorBatchFixture {
	t.Helper()

	fixture := competitorBatchFixture{
		tournamentID: uuid.New(), eventID: uuid.New(),
		fenced: uuid.New(), removable: uuid.New(), checkInTarget: uuid.New(),
	}
	opponent, stageID, poolID := uuid.New(), uuid.New(), uuid.New()

	t.Cleanup(func() {
		for _, sql := range []string{
			"DELETE FROM bouts WHERE tournament_id = ?",
			"DELETE FROM tournaments WHERE id = ?",
		} {
			if err := db.Exec(sql, fixture.tournamentID).Error; err != nil {
				t.Errorf("cleanup: %s: %v", sql, err)
			}
		}
		err := db.Exec("DELETE FROM athletes WHERE member_number IN (?, ?)",
			batchNewMemberNumber1, batchNewMemberNumber2).Error
		if err != nil {
			t.Errorf("cleanup athletes: %v", err)
		}
	})

	exec := func(sql string, values ...any) {
		t.Helper()
		require.NoError(t, db.Exec(sql, values...).Error)
	}
	exec(`INSERT INTO tournaments (id, name, visibility, code, status, created_by, created_at, updated_at)
		VALUES (?, 'Batch Fixture', 'private', ?, 'active', ?, now(), now())`,
		fixture.tournamentID, fixture.tournamentID.String()[:8], alexMorgan)
	for _, member := range []struct{ id, role string }{{alexMorgan, "admin"}, {jordanLee, "referee"}} {
		exec(`INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at)
			VALUES (?, ?, ?, now(), now())`, member.id, fixture.tournamentID, member.role)
	}
	exec(`INSERT INTO events (id, tournament_id, name, status, created_at, updated_at)
		VALUES (?, ?, 'Batch Fixture Foil', 'active', now(), now())`, fixture.eventID, fixture.tournamentID)
	for _, row := range []struct {
		id           uuid.UUID
		last, number any
	}{
		{fixture.fenced, "A", batchTakenMemberNumber},
		{fixture.removable, "B", nil},
		{fixture.checkInTarget, "C", nil},
		{opponent, "D", nil},
	} {
		exec(`INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, member_number, gender, birthdate, division, created_at, updated_at)
			VALUES (?, ?, ?, 'Fencer', ?, ?, 'O', '2000-01-01', 'Massachusetts', now(), now())`,
			row.id, fixture.eventID, fixture.tournamentID, row.last, row.number)
	}
	exec(`INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, created_at, updated_at)
		VALUES (?, ?, 4, 'upcoming', now(), now())`, stageID, fixture.eventID)
	exec(`INSERT INTO pools (id, pool_stage_id, number, referee_id, created_at, updated_at)
		VALUES (?, ?, 1, ?, now(), now())`, poolID, stageID, jordanLee)
	exec(`INSERT INTO bouts (tournament_id, points_to_win, status, competitor_1_id, competitor_2_id, pool_id, slot, referee_id, created_at, updated_at)
		VALUES (?, 5, 'ended', ?, ?, ?, 1, ?, now(), now())`,
		fixture.tournamentID, fixture.fenced, opponent, poolID, jordanLee)

	return fixture
}

func TestCompetitorBatchAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	fixture := insertCompetitorBatchFixture(t, db)
	post := func(path string, caller string, body any) *testkit.IntegrationTestBuilder {
		return testkit.New(t).Request(testkit.Request{
			App:     app,
			Route:   "/api/v1/competitors/" + path,
			Method:  testkit.POST,
			Body:    body,
			Headers: authHeaders(t, uuid.MustParse(caller)),
		})
	}
	exists := func(id uuid.UUID) bool {
		var count int64
		require.NoError(t, db.Table("competitors").Where("id = ?", id).Count(&count).Error)
		return count == 1
	}
	tournamentID := fixture.tournamentID.String()

	t.Run("delete removes what it can and reports the rest", func(t *testing.T) {
		missing := uuid.New()
		body := post("batch-delete", alexMorgan, map[string]any{
			"tournamentId": tournamentID,
			"ids":          []string{fixture.fenced.String(), fixture.removable.String(), missing.String()},
		}).AssertStatus(http.StatusOK).GetBody()

		assert.Equal(t, []any{fixture.removable.String()}, body["succeeded"])
		assert.ElementsMatch(t, []any{
			map[string]any{"id": fixture.fenced.String(), "message": "a competitor who has fenced a bout cannot be deleted"},
			map[string]any{"id": missing.String(), "message": "competitor not found"},
		}, body["failed"])
		assert.False(t, exists(fixture.removable))
		assert.True(t, exists(fixture.fenced))
	})

	t.Run("check-in sets checked_in_at for found ids only", func(t *testing.T) {
		missing := uuid.New()
		body := post("batch-check-in", alexMorgan, map[string]any{
			"tournamentId": tournamentID,
			"ids":          []string{fixture.checkInTarget.String(), missing.String()},
			"checkedIn":    true,
		}).AssertStatus(http.StatusOK).GetBody()

		assert.Equal(t, []any{fixture.checkInTarget.String()}, body["succeeded"])
		assert.Equal(t, []any{map[string]any{"id": missing.String(), "message": "competitor not found"}}, body["failed"])
		var checkedIn bool
		require.NoError(t, db.Raw("SELECT checked_in_at IS NOT NULL FROM competitors WHERE id = ?",
			fixture.checkInTarget).Scan(&checkedIn).Error)
		assert.True(t, checkedIn)
	})

	t.Run("create reports the duplicate member number at its index", func(t *testing.T) {
		item := func(first, memberNumber string) map[string]any {
			return map[string]any{
				"eventId": fixture.eventID.String(), "firstName": first, "lastName": "Batch", "gender": "O",
				"birthdate": "2001-02-03", "division": "Massachusetts", "memberNumber": memberNumber,
			}
		}
		body := post("batch-create", alexMorgan, map[string]any{
			"tournamentId": tournamentID,
			"competitors": []any{
				item("First", batchNewMemberNumber1),
				item("Second", batchTakenMemberNumber),
				item("Third", batchNewMemberNumber2),
			},
		}).AssertStatus(http.StatusOK).GetBody()

		created := body["created"].([]any)
		require.Len(t, created, 2)
		assert.Equal(t, "First", created[0].(map[string]any)["firstName"])
		assert.Equal(t, "Third", created[1].(map[string]any)["firstName"])
		assert.Equal(t,
			[]any{map[string]any{"index": float64(1), "message": competitor.DuplicateMemberNumberMessage}},
			body["failed"])
		var stored []string
		require.NoError(t, db.Raw("SELECT first_name FROM competitors WHERE event_id = ? AND last_name = 'Batch' ORDER BY first_name",
			fixture.eventID).Scan(&stored).Error)
		assert.Equal(t, []string{"First", "Third"}, stored)
	})

	t.Run("referee is refused", func(t *testing.T) {
		post("batch-delete", jordanLee, map[string]any{
			"tournamentId": tournamentID, "ids": []string{fixture.checkInTarget.String()},
		}).AssertStatus(http.StatusForbidden)
		assert.True(t, exists(fixture.checkInTarget))
	})
}
