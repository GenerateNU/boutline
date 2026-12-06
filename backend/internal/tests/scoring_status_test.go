package tests

import (
	"net/http"
	"strconv"
	"testing"
	"time"

	"boutline/internal/features/scoring"
	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

const scoringStatusNotActiveDetail = "scores can only change while the bout is active"

type scoringStatusFixture struct {
	upcomingBoutID uuid.UUID
	activeBoutID   uuid.UUID
	endedBoutID    uuid.UUID
	competitorID   uuid.UUID
}

// insertScoringStatusFixture builds a tournament of the test's own where Alex is
// admin and referee of three standalone bouts: upcoming, active and ended.
func insertScoringStatusFixture(t *testing.T, db *gorm.DB) scoringStatusFixture {
	t.Helper()

	tournamentID, eventID := uuid.New(), uuid.New()
	competitorIDs := []uuid.UUID{uuid.New(), uuid.New()}
	fixture := scoringStatusFixture{
		upcomingBoutID: uuid.New(),
		activeBoutID:   uuid.New(),
		endedBoutID:    uuid.New(),
		competitorID:   competitorIDs[0],
	}

	// Scorings and bouts restrict what they point at, so they go before the tournament.
	t.Cleanup(func() {
		for _, sql := range []string{
			"DELETE FROM scorings WHERE bout_id IN (SELECT id FROM bouts WHERE tournament_id = ?)",
			"DELETE FROM bouts WHERE tournament_id = ?",
			"DELETE FROM tournaments WHERE id = ?",
		} {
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
		VALUES (?, 'Scoring Status Fixture', 'private', ?, 'active', ?, now(), now())`,
		tournamentID, tournamentID.String()[:8], alexMorgan)
	exec(`INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at)
		VALUES (?, ?, 'admin', now(), now())`, alexMorgan, tournamentID)
	exec(`INSERT INTO events (id, tournament_id, name, status, created_at, updated_at)
		VALUES (?, ?, 'Scoring Status Épée', 'active', now(), now())`, eventID, tournamentID)
	for i, id := range competitorIDs {
		exec(`INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, gender, birthdate, division, created_at, updated_at)
			VALUES (?, ?, ?, 'Fencer', ?, 'O', '2000-01-01', 'Massachusetts', now(), now())`,
			id, eventID, tournamentID, []string{"Status One", "Status Two"}[i])
	}
	for status, id := range map[string]uuid.UUID{
		"upcoming": fixture.upcomingBoutID,
		"active":   fixture.activeBoutID,
		"ended":    fixture.endedBoutID,
	} {
		exec(`INSERT INTO bouts (id, tournament_id, referee_id, points_to_win, status, competitor_1_id, competitor_2_id, created_at, updated_at)
			VALUES (?, ?, ?, 5, ?, ?, ?, now(), now())`,
			id, tournamentID, alexMorgan, status, competitorIDs[0], competitorIDs[1])
	}

	return fixture
}

// The fakes can't show that the status guard's lock query runs against the real schema.
func TestScoringStatusGuardAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	fixture := insertScoringStatusFixture(t, db)
	headers := authHeaders(t, uuid.MustParse(alexMorgan))

	scoringRoute := func(boutID uuid.UUID) string {
		var id int64
		require.NoError(t, db.Raw(
			`INSERT INTO scorings (created_by, points, competitor_id, bout_id, created_at, updated_at)
			 VALUES (?, 1, ?, ?, now(), now()) RETURNING id`,
			alexMorgan, fixture.competitorID, boutID,
		).Scan(&id).Error)
		return "/api/v1/scoring/" + strconv.FormatInt(id, 10)
	}
	activeScoringRoute := scoringRoute(fixture.activeBoutID)
	upcomingScoringRoute := scoringRoute(fixture.upcomingBoutID)
	endedScoringRoute := scoringRoute(fixture.endedBoutID)

	touch := func(boutID uuid.UUID) map[string]any {
		return map[string]any{
			"created_by":    alexMorgan,
			"points":        1,
			"competitor_id": fixture.competitorID.String(),
			"bout_id":       boutID.String(),
		}
	}

	tests := []struct {
		name   string
		route  string
		method testkit.HTTPMethod
		body   map[string]any
		status int
	}{
		{name: "touch on an active bout", route: "/api/v1/scoring", method: testkit.POST, body: touch(fixture.activeBoutID), status: http.StatusCreated},
		{name: "touch on an upcoming bout", route: "/api/v1/scoring", method: testkit.POST, body: touch(fixture.upcomingBoutID), status: http.StatusConflict},
		{name: "touch on an ended bout", route: "/api/v1/scoring", method: testkit.POST, body: touch(fixture.endedBoutID), status: http.StatusConflict},
		{
			name: "update on an active bout", method: testkit.PATCH, body: map[string]any{"points": 2},
			route: activeScoringRoute, status: http.StatusOK,
		},
		{
			name: "revoke on an active bout", method: testkit.POST, body: map[string]any{"revoked_by": alexMorgan},
			route: activeScoringRoute + "/revoke", status: http.StatusOK,
		},
		{
			name: "update on an upcoming bout", method: testkit.PATCH, body: map[string]any{"points": 2},
			route: upcomingScoringRoute, status: http.StatusConflict,
		},
		{
			name: "revoke on an upcoming bout", method: testkit.POST, body: map[string]any{"revoked_by": alexMorgan},
			route: upcomingScoringRoute + "/revoke", status: http.StatusConflict,
		},
		{
			name: "update on an ended bout", method: testkit.PATCH, body: map[string]any{"points": 2},
			route: endedScoringRoute, status: http.StatusConflict,
		},
		{
			name: "revoke on an ended bout", method: testkit.POST, body: map[string]any{"revoked_by": alexMorgan},
			route: endedScoringRoute + "/revoke", status: http.StatusConflict,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := testkit.New(t).
				Request(testkit.Request{App: app, Route: tt.route, Method: tt.method, Body: tt.body, Headers: headers}).
				AssertStatus(tt.status)

			if tt.status == http.StatusConflict {
				result.AssertField("detail", scoringStatusNotActiveDetail)
			}
		})
	}
}

// The HTTP rows above stop at the service check, so this exercises the repository's lock guard directly.
func TestScoringRepositoryRejectsWritesToEndedBout(t *testing.T) {
	_, _, db := testkit.GetDBAndCacheTestApp(t)
	fixture := insertScoringStatusFixture(t, db)
	repo := scoring.NewScoringRepository(db)
	alexID := uuid.MustParse(alexMorgan)

	var endedID int64
	require.NoError(t, db.Raw(
		`INSERT INTO scorings (created_by, points, competitor_id, bout_id, created_at, updated_at)
		 VALUES (?, 1, ?, ?, now(), now()) RETURNING id`,
		alexMorgan, fixture.competitorID, fixture.endedBoutID,
	).Scan(&endedID).Error)

	countScorings := func(boutID uuid.UUID) (count int64) {
		require.NoError(t, db.Raw("SELECT count(*) FROM scorings WHERE bout_id = ?", boutID).Scan(&count).Error)
		return count
	}
	endedRow := func() scoring.Scoring {
		stored := scoring.Scoring{}
		require.NoError(t, db.First(&stored, endedID).Error)
		return stored
	}

	now := time.Now()
	tests := []struct {
		name  string
		write func() error
	}{
		{
			name: "create",
			write: func() error {
				return repo.CreateScoring(t.Context(), &scoring.Scoring{
					CreatedBy: alexID, Points: 1, CompetitorID: fixture.competitorID, BoutID: fixture.endedBoutID,
				})
			},
		},
		{
			name: "update",
			write: func() error {
				return repo.UpdateScoring(t.Context(), &scoring.Scoring{
					ID: endedID, Points: 3, CompetitorID: fixture.competitorID, BoutID: fixture.endedBoutID,
				})
			},
		},
		{
			name: "revoke",
			write: func() error {
				return repo.RevokeScoring(t.Context(), &scoring.Scoring{
					ID: endedID, BoutID: fixture.endedBoutID, RevokedAt: &now, RevokedBy: &alexID,
				})
			},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			before := countScorings(fixture.endedBoutID)

			require.Error(t, tt.write())

			assert.Equal(t, before, countScorings(fixture.endedBoutID))
			stored := endedRow()
			assert.Equal(t, 1, stored.Points)
			assert.Nil(t, stored.RevokedAt)
		})
	}

	t.Run("create on an active bout succeeds", func(t *testing.T) {
		require.NoError(t, repo.CreateScoring(t.Context(), &scoring.Scoring{
			CreatedBy: alexID, Points: 1, CompetitorID: fixture.competitorID, BoutID: fixture.activeBoutID,
		}))
		assert.Equal(t, int64(1), countScorings(fixture.activeBoutID))
	})
}
