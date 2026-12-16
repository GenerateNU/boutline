package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

type advanceFixture struct {
	tournamentID, eventID, deID uuid.UUID
	seeds                       []uuid.UUID
	bouts                       map[int]uuid.UUID // slot of the first round -> bout id
}

// insertAdvanceFixture seeds an active tournament Alex runs and referees, a direct
// elimination with fencers seeded 1..n, and bouts of the bracket-of-4 first round,
// given as {slot, top seed, bottom seed}.
func insertAdvanceFixture(t *testing.T, db *gorm.DB, fencers int, status string, pairings [][3]int) advanceFixture {
	t.Helper()

	fixture := advanceFixture{
		tournamentID: uuid.New(), eventID: uuid.New(), deID: uuid.New(),
		bouts: map[int]uuid.UUID{},
	}

	// Bouts and entries restrict what they point at, so they go before the tournament.
	t.Cleanup(func() {
		for _, sql := range []string{
			"DELETE FROM scorings WHERE bout_id IN (SELECT id FROM bouts WHERE tournament_id = ?)",
			"DELETE FROM bouts WHERE tournament_id = ?",
			"DELETE FROM direct_elimination_entries WHERE direct_elimination_id IN (SELECT id FROM direct_eliminations WHERE event_id = (SELECT id FROM events WHERE tournament_id = ?))",
			"DELETE FROM direct_eliminations WHERE event_id IN (SELECT id FROM events WHERE tournament_id = ?)",
			"DELETE FROM tournaments WHERE id = ?",
		} {
			if err := db.Exec(sql, fixture.tournamentID).Error; err != nil {
				t.Errorf("cleanup: %s: %v", sql, err)
			}
		}
	})

	exec := func(sql string, values ...any) {
		t.Helper()
		require.NoError(t, db.Exec(sql, values...).Error)
	}
	exec(`INSERT INTO tournaments (id, name, visibility, code, status, created_by, created_at, updated_at)
		VALUES (?, 'Advance Fixture', 'private', ?, 'active', ?, now(), now())`,
		fixture.tournamentID, fixture.tournamentID.String()[:8], alexMorgan)
	exec(`INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at)
		VALUES (?, ?, 'admin', now(), now())`, alexMorgan, fixture.tournamentID)
	exec(`INSERT INTO events (id, tournament_id, name, status, created_at, updated_at)
		VALUES (?, ?, 'Advance Fixture Épée', 'active', now(), now())`, fixture.eventID, fixture.tournamentID)
	exec(`INSERT INTO direct_eliminations (id, status, event_id, created_at, updated_at)
		VALUES (?, 'active', ?, now(), now())`, fixture.deID, fixture.eventID)

	for seed := 1; seed <= fencers; seed++ {
		id := uuid.New()
		fixture.seeds = append(fixture.seeds, id)
		exec(`INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, gender, birthdate, division, created_at, updated_at)
			VALUES (?, ?, ?, 'Fencer', ?, 'O', '2000-01-01', 'Massachusetts', now(), now())`,
			id, fixture.eventID, fixture.tournamentID, "Advance "+string(rune('0'+seed)))
		exec(`INSERT INTO direct_elimination_entries (direct_elimination_id, competitor_id, seed, created_at, updated_at)
			VALUES (?, ?, ?, now(), now())`, fixture.deID, id, seed)
	}
	for _, pairing := range pairings {
		id := uuid.New()
		fixture.bouts[pairing[0]] = id
		exec(`INSERT INTO bouts (id, tournament_id, referee_id, points_to_win, time_limit_seconds, status,
				competitor_1_id, competitor_2_id, direct_elimination_id, round_size, slot, created_at, updated_at)
			VALUES (?, ?, ?, 5, 120, ?, ?, ?, ?, 4, ?, now(), now())`,
			id, fixture.tournamentID, alexMorgan, status,
			fixture.seeds[pairing[1]-1], fixture.seeds[pairing[2]-1], fixture.deID, pairing[0])
	}

	return fixture
}

func insertTouches(t *testing.T, db *gorm.DB, boutID, competitorID uuid.UUID, points int) {
	t.Helper()

	require.NoError(t, db.Exec(`INSERT INTO scorings (created_by, points, competitor_id, bout_id, created_at, updated_at)
		VALUES (?, ?, ?, ?, now(), now())`, alexMorgan, points, competitorID, boutID).Error)
}

type storedBout struct {
	ID            uuid.UUID
	Status        string
	Competitor1ID uuid.UUID `gorm:"column:competitor_1_id"`
	Competitor2ID uuid.UUID `gorm:"column:competitor_2_id"`
	RefereeID     *uuid.UUID
	PointsToWin   int
	TimeLimit     int `gorm:"column:time_limit_seconds"`
}

func boutsAt(t *testing.T, db *gorm.DB, deID uuid.UUID, roundSize, slot int) []storedBout {
	t.Helper()

	var found []storedBout
	require.NoError(t, db.Raw(`SELECT id, status, competitor_1_id, competitor_2_id, referee_id, points_to_win, time_limit_seconds
		FROM bouts WHERE direct_elimination_id = ? AND round_size = ? AND slot = ?`, deID, roundSize, slot).Scan(&found).Error)

	return found
}

// postStatus is for goroutines, where the testkit builder's require calls are unsafe.
func postStatus(app *fiber.App, route string, headers map[string]string, body any) (int, error) {
	encoded, err := json.Marshal(body)
	if err != nil {
		return 0, err
	}
	req := httptest.NewRequest(http.MethodPost, route, bytes.NewReader(encoded))
	req.Header.Set(fiber.HeaderContentType, fiber.MIMEApplicationJSON)
	for key, value := range headers {
		req.Header.Set(key, value)
	}
	resp, err := app.Test(req)
	if err != nil {
		return 0, err
	}
	defer func() { _ = resp.Body.Close() }()

	return resp.StatusCode, nil
}

func postBout(t *testing.T, app *fiber.App, headers map[string]string, boutID uuid.UUID, action string, body any) *testkit.IntegrationTestBuilder {
	t.Helper()

	return testkit.New(t).Request(testkit.Request{
		App: app, Route: "/api/v1/bouts/" + boutID.String() + "/" + action, Method: testkit.POST, Body: body, Headers: headers,
	})
}

// Two semifinals recorded at once must seat the final exactly once, from both winners.
func TestSemifinalResultsSeatTheFinalOnceAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	headers := authHeaders(t, uuid.MustParse(alexMorgan))

	for range 10 {
		fixture := insertAdvanceFixture(t, db, 4, "upcoming", [][3]int{{1, 1, 4}, {2, 2, 3}})

		var wg sync.WaitGroup
		statuses := make([]int, 2)
		errs := make([]error, 2)
		for i, slot := range []int{1, 2} {
			wg.Add(1)
			go func() {
				defer wg.Done()
				route := "/api/v1/bouts/" + fixture.bouts[slot].String() + "/result"
				statuses[i], errs[i] = postStatus(app, route, headers,
					map[string]any{"competitor_1_score": 5, "competitor_2_score": 3})
			}()
		}
		wg.Wait()

		require.NoError(t, errs[0])
		require.NoError(t, errs[1])
		assert.Equal(t, []int{http.StatusCreated, http.StatusCreated}, statuses)

		final := boutsAt(t, db, fixture.deID, 2, 1)
		require.Len(t, final, 1)
		assert.Equal(t, "upcoming", final[0].Status)
		assert.Equal(t, fixture.seeds[0], final[0].Competitor1ID)
		assert.Equal(t, fixture.seeds[1], final[0].Competitor2ID)
		assert.Nil(t, final[0].RefereeID)
		assert.Equal(t, 5, final[0].PointsToWin)
		assert.Equal(t, 120, final[0].TimeLimit)

		// A retried result is refused and seats nothing more.
		postBout(t, app, headers, fixture.bouts[1], "result", map[string]any{"competitor_1_score": 5, "competitor_2_score": 3}).
			AssertStatus(http.StatusConflict)
		assert.Len(t, boutsAt(t, db, fixture.deID, 2, 1), 1)
	}
}

func TestEndBoutAdvancesAndRefusesATieAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	headers := authHeaders(t, uuid.MustParse(alexMorgan))

	t.Run("ending a winning semifinal seats the next round", func(t *testing.T) {
		fixture := insertAdvanceFixture(t, db, 3, "active", [][3]int{{2, 2, 3}})
		insertTouches(t, db, fixture.bouts[2], fixture.seeds[1], 5)
		insertTouches(t, db, fixture.bouts[2], fixture.seeds[2], 3)

		postBout(t, app, headers, fixture.bouts[2], "end", nil).AssertStatus(http.StatusOK).AssertField("status", "ended")

		final := boutsAt(t, db, fixture.deID, 2, 1)
		require.Len(t, final, 1)
		assert.Equal(t, fixture.seeds[0], final[0].Competitor1ID)
		assert.Equal(t, fixture.seeds[1], final[0].Competitor2ID)

		// Neither the ended feeder nor the bout it seated can be deleted out of the bracket.
		for _, boutID := range []uuid.UUID{fixture.bouts[2], final[0].ID} {
			testkit.New(t).
				Request(testkit.Request{App: app, Route: "/api/v1/bouts/" + boutID.String(), Method: testkit.DELETE, Headers: headers}).
				AssertStatus(http.StatusConflict).
				AssertField("detail", "a tableau bout can't be deleted")
		}
		assert.Len(t, boutsAt(t, db, fixture.deID, 4, 2), 1)
		assert.Len(t, boutsAt(t, db, fixture.deID, 2, 1), 1)
	})

	t.Run("a tied bout with no advantage can't end", func(t *testing.T) {
		fixture := insertAdvanceFixture(t, db, 4, "active", [][3]int{{1, 1, 4}, {2, 2, 3}})
		insertTouches(t, db, fixture.bouts[1], fixture.seeds[0], 2)
		insertTouches(t, db, fixture.bouts[1], fixture.seeds[3], 2)

		postBout(t, app, headers, fixture.bouts[1], "end", nil).
			AssertStatus(http.StatusConflict).
			AssertField("detail", "a tableau bout can't end tied; start overtime first")

		semifinal := boutsAt(t, db, fixture.deID, 4, 1)
		require.Len(t, semifinal, 1)
		assert.Equal(t, "active", semifinal[0].Status)
		assert.Empty(t, boutsAt(t, db, fixture.deID, 2, 1))
	})
}

func TestFinalCompletesTheEventAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	headers := authHeaders(t, uuid.MustParse(alexMorgan))
	fixture := insertAdvanceFixture(t, db, 4, "upcoming", [][3]int{{1, 1, 4}, {2, 2, 3}})
	completeRoute := "/api/v1/direct-eliminations/" + fixture.deID.String() + "/complete"
	result := map[string]any{"competitor_1_score": 5, "competitor_2_score": 3}

	testkit.New(t).
		Request(testkit.Request{App: app, Route: completeRoute, Method: testkit.POST, Headers: headers}).
		AssertStatus(http.StatusConflict).
		AssertField("detail", "the final hasn't ended")

	// Seed 1 beats 4 and seed 3 beats 2, so the final is seed 1 against seed 3.
	postBout(t, app, headers, fixture.bouts[1], "result", result).AssertStatus(http.StatusCreated)
	postBout(t, app, headers, fixture.bouts[2], "result", map[string]any{"competitor_1_score": 3, "competitor_2_score": 5}).
		AssertStatus(http.StatusCreated)

	var final struct{ ID uuid.UUID }
	require.NoError(t, db.Raw(`SELECT id FROM bouts WHERE direct_elimination_id = ? AND round_size = 2 AND slot = 1`, fixture.deID).
		Scan(&final).Error)
	require.NotEqual(t, uuid.Nil, final.ID)

	postBout(t, app, headers, final.ID, "claim", nil).AssertStatus(http.StatusOK)
	postBout(t, app, headers, final.ID, "result", result).AssertStatus(http.StatusCreated)

	var ended struct {
		DEStatus, EventStatus string
		DEDone, EventDone     bool
	}
	require.NoError(t, db.Raw(`SELECT de.status AS de_status, e.status AS event_status,
			de.completed_at IS NOT NULL AS de_done, e.completed_at IS NOT NULL AS event_done
		FROM direct_eliminations de JOIN events e ON e.id = de.event_id WHERE de.id = ?`, fixture.deID).Scan(&ended).Error)
	assert.Equal(t, "ended", ended.DEStatus)
	assert.Equal(t, "ended", ended.EventStatus)
	assert.True(t, ended.DEDone)
	assert.True(t, ended.EventDone)

	body := testkit.New(t).
		Request(testkit.Request{
			App: app, Route: "/api/v1/events/" + fixture.eventID.String() + "/results", Method: testkit.GET, Headers: headers,
		}).
		AssertStatus(http.StatusOK).
		GetBody()
	rows := asObjects(t, body["data"], "data")
	require.Len(t, rows, 4)
	places := make([]float64, len(rows))
	for i, row := range rows {
		places[i] = row["place"].(float64)
	}
	assert.Equal(t, []float64{1, 2, 3, 3}, places)

	testkit.New(t).
		Request(testkit.Request{App: app, Route: completeRoute, Method: testkit.POST, Headers: headers}).
		AssertStatus(http.StatusConflict).
		AssertField("detail", "the direct elimination has already ended")
}
