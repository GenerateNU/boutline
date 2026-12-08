package tests

import (
	"net/http"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestStartOvertime(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)

	created := send(t, app, testkit.POST, "/api/v1/bouts", map[string]any{
		"tournament_id": fallOpen2026, "pool_id": doubleTouchEpeePool, "referee_id": jordanLee,
		"competitor_1_id": mayaChen, "competitor_2_id": liamOBrien,
		"points_to_win": 5, "location": "Strip 1", "group_number": 1,
	}, http.StatusCreated)
	boutID := createdID(t, created)
	boutRoute := "/api/v1/bouts/" + boutID
	// Registered first so it runs last: scorings.bout_id is RESTRICT, so the scorings go before the bout.
	t.Cleanup(func() { send(t, app, testkit.DELETE, boutRoute, nil, http.StatusNoContent) })
	sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/start", nil, http.StatusOK)
	t.Cleanup(func() {
		if err := db.Exec("DELETE FROM scorings WHERE bout_id = ?", boutID).Error; err != nil {
			t.Errorf("cleanup: delete scorings for bout %s: %v", boutID, err)
		}
	})

	sendAs(t, app, alexMorgan, testkit.POST, boutRoute+"/overtime", nil, http.StatusForbidden)

	started := sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/overtime", nil, http.StatusOK)
	advantage := started["advantage_competitor_id"]
	assert.Contains(t, []any{mayaChen, liamOBrien}, advantage)
	assert.NotNil(t, started["overtime_started_at"])
	assert.Equal(t, float64(0), started["clock_elapsed_ms"])

	again := sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/overtime", nil, http.StatusOK)
	assert.Equal(t, advantage, again["advantage_competitor_id"])
	assert.Equal(t, started["overtime_started_at"], again["overtime_started_at"])

	sendAs(t, app, jordanLee, testkit.POST, doubleTouchRoute,
		map[string]any{"created_by": jordanLee, "bout_id": boutID}, http.StatusConflict)

	touch := sendAs(t, app, jordanLee, testkit.POST, "/api/v1/scoring", map[string]any{
		"created_by": jordanLee, "bout_id": boutID, "competitor_id": advantage, "kind": "touch",
	}, http.StatusCreated)
	sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/overtime", nil, http.StatusOK)

	history := sendAs(t, app, jordanLee, testkit.GET, "/api/v1/scoring/match/"+boutID+"/history", nil, http.StatusOK)["data"].([]any)
	require.Len(t, history, 2)
	assert.Equal(t, "touch", history[0].(map[string]any)["kind"])
	overtime := history[1].(map[string]any)
	assert.Equal(t, "overtime", overtime["kind"])
	assert.Equal(t, advantage, overtime["competitor_id"])
	assert.Equal(t, float64(0), overtime["competitor_1_score"])
	assert.Equal(t, float64(0), overtime["competitor_2_score"])

	// An overtime touch can still be undone; the bout then ends.
	sendAs(t, app, jordanLee, testkit.POST, "/api/v1/scoring/"+idString(touch)+"/revoke",
		map[string]any{"revoked_by": jordanLee}, http.StatusOK)
	sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/end", nil, http.StatusOK)
}
