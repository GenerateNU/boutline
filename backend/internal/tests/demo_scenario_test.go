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

const demoRoute = "/api/v1/demo/scenarios"

// demoCleanup removes a scenario's rows; scorings, bouts and draw entries restrict their parents, the rest cascade from the tournament.
func demoCleanup(t *testing.T, db *gorm.DB, tournamentID string) {
	t.Helper()

	t.Cleanup(func() {
		for _, cleanup := range []string{
			"DELETE FROM scorings WHERE bout_id IN (SELECT id FROM bouts WHERE tournament_id = ?)",
			"DELETE FROM bouts WHERE tournament_id = ?",
			"DELETE FROM direct_elimination_entries WHERE competitor_id IN (SELECT id FROM competitors WHERE tournament_id = ?)",
			"DELETE FROM tournaments WHERE id = ?",
		} {
			if err := db.Exec(cleanup, tournamentID).Error; err != nil {
				t.Errorf("cleanup: %s: %v", cleanup, err)
			}
		}
	})
}

func createDemo(t *testing.T, app *fiber.App, db *gorm.DB, scenario string) map[string]any {
	t.Helper()

	created := send(t, app, testkit.POST, demoRoute, map[string]any{"scenario": scenario}, http.StatusCreated)
	demoCleanup(t, db, created["tournament_id"].(string))

	return created
}

// postDemo reports a failure with assert and returns nil, since it runs off the test goroutine where require cannot.
func postDemo(t *testing.T, app *fiber.App, scenario string) map[string]any {
	t.Helper()

	payload, err := json.Marshal(map[string]any{"scenario": scenario})
	if !assert.NoError(t, err) {
		return nil
	}
	req := httptest.NewRequest(http.MethodPost, demoRoute, bytes.NewReader(payload))
	req.Header.Set(fiber.HeaderContentType, fiber.MIMEApplicationJSON)
	for key, value := range authHeaders(t, uuid.MustParse(alexMorgan)) {
		req.Header.Set(key, value)
	}
	resp, err := app.Test(req)
	if !assert.NoError(t, err) {
		return nil
	}
	defer func() { _ = resp.Body.Close() }()

	var created map[string]any
	if !assert.Equal(t, http.StatusCreated, resp.StatusCode) || !assert.NoError(t, json.NewDecoder(resp.Body).Decode(&created)) {
		return nil
	}

	return created
}

func demoCount(t *testing.T, db *gorm.DB, sql, tournamentID string) int {
	t.Helper()

	var count int
	require.NoError(t, db.Raw(sql, tournamentID).Scan(&count).Error)

	return count
}

func TestDemoScenariosAreIndependent(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)

	var wg sync.WaitGroup
	results := make([]map[string]any, 2)
	for i := range results {
		wg.Go(func() { results[i] = postDemo(t, app, "de_started") })
	}
	wg.Wait()
	for _, created := range results {
		require.NotNil(t, created)
		demoCleanup(t, db, created["tournament_id"].(string))
	}

	assert.NotEqual(t, results[0]["tournament_id"], results[1]["tournament_id"])
	assert.NotEqual(t, results[0]["code"], results[1]["code"])
	for _, created := range results {
		id := created["tournament_id"].(string)
		assert.Equal(t, 24, demoCount(t, db, "SELECT count(*) FROM competitors WHERE tournament_id = ?", id))
		assert.Equal(t, 69, demoCount(t, db, "SELECT count(*) FROM bouts WHERE tournament_id = ?", id))
		assert.Equal(t, 16, demoCount(t, db, `SELECT count(*) FROM direct_elimination_entries e
			JOIN direct_eliminations d ON d.id = e.direct_elimination_id JOIN events ev ON ev.id = d.event_id WHERE ev.tournament_id = ?`, id))
		assert.Equal(t, 2, demoCount(t, db, "SELECT count(*) FROM tournament_users WHERE tournament_id = ?", id))
	}
}

func TestDemoTableauShowsTheDrawnBouts(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	created := createDemo(t, app, db, "de_started")

	tableau := send(t, app, testkit.GET, "/api/v1/events/"+created["event_id"].(string)+"/tableau", nil, http.StatusOK)
	rounds := tableau["rounds"].([]any)
	require.Len(t, rounds, 4)

	roundOf16 := rounds[0].(map[string]any)["bouts"].([]any)
	require.Len(t, roundOf16, 8)
	ended := 0
	for _, b := range roundOf16 {
		if b.(map[string]any)["status"] == "ended" {
			ended++
		}
	}
	assert.Equal(t, 2, ended)
	assert.Len(t, rounds[1].(map[string]any)["bouts"], 1)
	assert.Equal(t, created["focus"].(map[string]any)["bout_id"], roundOf16[2].(map[string]any)["id"])
}

func TestDemoRefereeFinishesTheLastPoolBout(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	created := createDemo(t, app, db, "pools_one_left")
	focus := created["focus"].(map[string]any)
	boutRoute := "/api/v1/bouts/" + focus["bout_id"].(string)
	assert.Equal(t, seedRefereeEmail, created["referee_email"])

	sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/claim", nil, http.StatusOK)
	sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/result",
		map[string]any{"competitor_1_score": 5, "competitor_2_score": 3}, http.StatusCreated)

	var stageID string
	require.NoError(t, db.Raw("SELECT pool_stage_id FROM pools WHERE id = ?", focus["pool_id"]).Scan(&stageID).Error)
	confirmed := send(t, app, testkit.POST, "/api/v1/pool-stages/"+stageID+"/confirm", nil, http.StatusOK)
	assert.Equal(t, "ended", confirmed["status"])
}

func TestDemoScenarioRefusals(t *testing.T) {
	app := testkit.GetDBTestApp(t)

	testkit.New(t).
		Request(testkit.Request{App: app, Route: demoRoute, Method: testkit.POST, Body: map[string]any{"scenario": "created"}}).
		AssertStatus(http.StatusUnauthorized)

	body := send(t, app, testkit.POST, demoRoute,
		map[string]any{"scenario": "created", "referee_email": "nobody@boutline.dev"}, http.StatusBadRequest)
	assert.Equal(t, "the referee must be your own account or a seeded demo account", body["detail"])
}

func TestDemoScenarioStatuses(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)

	tests := []struct {
		scenario, tournamentStatus, eventStatus string
	}{
		{"created", "pending", "upcoming"},
		{"pools_started", "active", "active"},
		{"pools_one_left", "active", "active"},
		{"de_started", "active", "active"},
		{"de_final", "active", "active"},
	}
	for _, tt := range tests {
		t.Run(tt.scenario, func(t *testing.T) {
			created := createDemo(t, app, db, tt.scenario)

			tournament := send(t, app, testkit.GET, "/api/v1/tournaments/"+created["tournament_id"].(string), nil, http.StatusOK)
			event := send(t, app, testkit.GET, "/api/v1/events/"+created["event_id"].(string), nil, http.StatusOK)
			assert.Equal(t, tt.tournamentStatus, tournament["status"])
			assert.Equal(t, tt.eventStatus, event["status"])
			assert.Equal(t, tt.eventStatus == "active", event["started_at"] != nil)
		})
	}
}
