package tests

import (
	"fmt"
	"net/http"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const (
	doubleTouchEpeePool = "f1000000-0000-4000-8000-000000000001"
	mayaChen            = "d0000000-0000-4000-8000-000000000001"
	liamOBrien          = "d0000000-0000-4000-8000-000000000002"
	doubleTouchRoute    = "/api/v1/scoring/double-touch"
)

func TestDoubleTouchInEpee(t *testing.T) {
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
	t.Cleanup(func() { sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/end", nil, http.StatusOK) })
	t.Cleanup(func() {
		if err := db.Exec("DELETE FROM scorings WHERE bout_id = ?", boutID).Error; err != nil {
			t.Errorf("cleanup: delete scorings for bout %s: %v", boutID, err)
		}
	})

	double := sendAs(t, app, jordanLee, testkit.POST, doubleTouchRoute,
		map[string]any{"created_by": jordanLee, "bout_id": boutID}, http.StatusCreated)
	rows, ok := double["data"].([]any)
	require.True(t, ok && len(rows) == 2, "double touch returned %v", double)
	first, second := rows[0].(map[string]any), rows[1].(map[string]any)
	assert.NotNil(t, first["pair_id"])
	assert.Equal(t, first["pair_id"], second["pair_id"])
	assert.Equal(t, mayaChen, first["competitor_id"])
	assert.Equal(t, liamOBrien, second["competitor_id"])

	historyRoute := "/api/v1/scoring/match/" + boutID + "/history"
	history := sendAs(t, app, jordanLee, testkit.GET, historyRoute, nil, http.StatusOK)["data"].([]any)
	require.Len(t, history, 1)
	entry := history[0].(map[string]any)
	assert.Equal(t, "double", entry["kind"])
	assert.Equal(t, float64(1), entry["competitor_1_score"])
	assert.Equal(t, float64(1), entry["competitor_2_score"])

	sendAs(t, app, jordanLee, testkit.POST, "/api/v1/scoring/"+idString(first)+"/revoke",
		map[string]any{"revoked_by": jordanLee}, http.StatusOK)

	live := sendAs(t, app, jordanLee, testkit.GET, "/api/v1/scoring/match/"+boutID, nil, http.StatusOK)
	assert.Empty(t, live["data"], "revoking one row of a double must revoke both")
	sendAs(t, app, jordanLee, testkit.POST, "/api/v1/scoring/"+idString(second)+"/revoke",
		map[string]any{"revoked_by": jordanLee}, http.StatusConflict)
}

func TestDoubleTouchRefusedInFoil(t *testing.T) {
	app := testkit.GetDBTestApp(t)
	poolID := createPool(t, app, 94)
	boutRoute := createPoolBout(t, app, poolID)
	sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/start", nil, http.StatusOK)
	t.Cleanup(func() { sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/end", nil, http.StatusOK) })

	testkit.New(t).
		Request(testkit.Request{
			App: app, Route: doubleTouchRoute, Method: testkit.POST,
			Body:    map[string]any{"created_by": jordanLee, "bout_id": boutRoute[len("/api/v1/bouts/"):]},
			Headers: authHeaders(t, uuid.MustParse(jordanLee)),
		}).
		AssertStatus(http.StatusBadRequest)
}

func idString(row map[string]any) string {
	return fmt.Sprintf("%.0f", row["id"].(float64))
}
