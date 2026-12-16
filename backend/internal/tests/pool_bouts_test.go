package tests

import (
	"net/http"
	"sync"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const (
	alexMorgan = "a0000000-0000-4000-8000-000000000001"
	jordanLee  = "a0000000-0000-4000-8000-000000000002"
	samRivera  = "a0000000-0000-4000-8000-000000000003"
	sofiaRusso = "d0000000-0000-4000-8000-000000000033"
	lenaFisher = "d0000000-0000-4000-8000-000000000034"
	meiTanaka  = "d0000000-0000-4000-8000-000000000035"
	zaraAhmed  = "d0000000-0000-4000-8000-000000000036"
)

// These tests build their own pools and bouts rather than editing seeded ones,
// so the shared database is left as the seed wrote it. Each uses its own pool
// number so they can't collide.
func TestPoolEditReachesItsUpcomingBouts(t *testing.T) {
	app := testkit.GetDBTestApp(t)
	poolID := createPool(t, app, 90)
	poolRoute := "/api/v1/pools/" + poolID

	upcoming := createPoolBout(t, app, poolID)
	started := createPoolBout(t, app, poolID)
	// Only the bout's assigned referee, Jordan through the pool, may start and end it.
	sendAs(t, app, jordanLee, testkit.POST, started+"/start", nil, http.StatusOK)
	t.Cleanup(func() { sendAs(t, app, jordanLee, testkit.POST, started+"/end", nil, http.StatusOK) })

	send(t, app, testkit.PATCH, poolRoute, map[string]any{
		"number": 91, "strip": "Strip 10", "referee_id": samRivera,
	}, http.StatusOK)

	tests := []struct {
		name  string
		route string
		want  map[string]any
	}{
		{
			name:  "upcoming bout follows the pool",
			route: upcoming,
			want:  map[string]any{"location": "Strip 10", "group_number": float64(91), "referee_id": samRivera},
		},
		{
			name:  "started bout keeps what it was fenced with",
			route: started,
			want:  map[string]any{"location": "Strip 9", "group_number": float64(90), "referee_id": jordanLee},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			body := send(t, app, testkit.GET, tt.route, nil, http.StatusOK)
			for field, want := range tt.want {
				assert.Equal(t, want, body[field], field)
			}
		})
	}
}

// A bout given its own referee isn't swept up when the pool's referee changes.
func TestPoolRefereeChangeKeepsBoutsWithTheirOwnReferee(t *testing.T) {
	app := testkit.GetDBTestApp(t)
	poolID := createPool(t, app, 92)
	poolRoute := "/api/v1/pools/" + poolID
	following := createPoolBout(t, app, poolID)
	ownReferee := createPoolBout(t, app, poolID)
	send(t, app, testkit.PATCH, ownReferee, map[string]any{"referee_id": samRivera}, http.StatusOK)

	send(t, app, testkit.PATCH, poolRoute, map[string]any{"referee_id": ""}, http.StatusOK)

	assert.Nil(t, send(t, app, testkit.GET, following, nil, http.StatusOK)["referee_id"])
	assert.Equal(t, samRivera, send(t, app, testkit.GET, ownReferee, nil, http.StatusOK)["referee_id"])

	send(t, app, testkit.PATCH, poolRoute, map[string]any{"referee_id": jordanLee}, http.StatusOK)

	assert.Equal(t, jordanLee, send(t, app, testkit.GET, following, nil, http.StatusOK)["referee_id"])
	assert.Equal(t, samRivera, send(t, app, testkit.GET, ownReferee, nil, http.StatusOK)["referee_id"])
}

// A move clears and assigns in one transaction: a retry lands the same way, a failed
// assign leaves the referee where they were, and the clear skips what someone else holds.
func TestMoveRefereeIsAtomicAndIdempotent(t *testing.T) {
	app := testkit.GetDBTestApp(t)
	poolID := createPool(t, app, 93)
	poolRoute := "/api/v1/pools/" + poolID
	moveRoute := "/api/v1/tournaments/" + fallOpen2026 + "/users/" + jordanLee + "/assignment"
	picked := createPoolBout(t, app, poolID)
	other := createPoolBout(t, app, poolID)
	// Started in the seeded epee pool, whose stage is already active, so this pool stays unstarted.
	started := createDoubleTouchBout(t, app)
	sendAs(t, app, jordanLee, testkit.POST, started+"/start", nil, http.StatusOK)
	t.Cleanup(func() { sendAs(t, app, jordanLee, testkit.POST, started+"/end", nil, http.StatusOK) })
	place := func(boutRoute string) map[string]any {
		if boutRoute == "" {
			return map[string]any{"pool_id": poolID}
		}
		return map[string]any{"pool_id": poolID, "bout_id": boutRoute[len("/api/v1/bouts/"):]}
	}
	refereeOf := func(route string) any {
		return send(t, app, testkit.GET, route, nil, http.StatusOK)["referee_id"]
	}

	poolToBout := map[string]any{"from": place(""), "to": place(picked)}
	for range 2 {
		send(t, app, testkit.PUT, moveRoute, poolToBout, http.StatusNoContent)
		assert.Nil(t, refereeOf(poolRoute))
		assert.Equal(t, jordanLee, refereeOf(picked))
		assert.Nil(t, refereeOf(other))
	}

	send(t, app, testkit.PUT, moveRoute, map[string]any{"from": place(picked), "to": map[string]any{
		"pool_id": doubleTouchEpeePool, "bout_id": started[len("/api/v1/bouts/"):],
	}}, http.StatusConflict)
	assert.Equal(t, jordanLee, refereeOf(picked), "a failed assign leaves them where they were")

	send(t, app, testkit.PATCH, picked, map[string]any{"referee_id": samRivera}, http.StatusOK)
	send(t, app, testkit.PUT, moveRoute, map[string]any{"from": place(picked), "to": place("")}, http.StatusNoContent)
	assert.Equal(t, jordanLee, refereeOf(poolRoute))
	assert.Equal(t, samRivera, refereeOf(picked), "the clear skips a bout someone else now holds")

	adminMove := "/api/v1/tournaments/" + fallOpen2026 + "/users/" + alexMorgan + "/assignment"
	send(t, app, testkit.PUT, adminMove, map[string]any{"to": place("")}, http.StatusBadRequest)
}

func TestConcurrentPoolBoutsTakeDistinctSlots(t *testing.T) {
	app := testkit.GetDBTestApp(t)
	poolID := createPool(t, app, 92)

	const creates = 5
	bodies := make([]map[string]any, creates)
	var wg sync.WaitGroup
	for i := range creates {
		wg.Go(func() {
			bodies[i] = send(t, app, testkit.POST, "/api/v1/bouts", poolBoutBody(poolID), http.StatusCreated)
		})
	}
	wg.Wait()

	// Clean up every bout that was created before asserting, so one failed
	// create can't leave the rest behind and block the pool's deletion.
	slots := make([]any, 0, creates)
	for _, body := range bodies {
		if id, ok := body["id"].(string); ok {
			t.Cleanup(func() { send(t, app, testkit.DELETE, "/api/v1/bouts/"+id, nil, http.StatusNoContent) })
		}
		slots = append(slots, body["slot"])
	}

	// Slots 1 to 6 are the bouts pool create made.
	assert.ElementsMatch(t, []any{float64(7), float64(8), float64(9), float64(10), float64(11)}, slots)
}

func TestPoolBoutCopiesItsPool(t *testing.T) {
	app := testkit.GetDBTestApp(t)
	poolID := createPool(t, app, 93)

	body := poolBoutBody(poolID)
	body["referee_id"], body["location"], body["group_number"] = samRivera, "Strip 1", 1
	created := send(t, app, testkit.POST, "/api/v1/bouts", body, http.StatusCreated)
	route := "/api/v1/bouts/" + createdID(t, created)
	t.Cleanup(func() { send(t, app, testkit.DELETE, route, nil, http.StatusNoContent) })

	assert.Equal(t, jordanLee, created["referee_id"])
	assert.Equal(t, "Strip 9", created["location"])
	assert.Equal(t, float64(93), created["group_number"])
}

// Creates race a pool edit; whichever order they land in, every upcoming bout
// must end up with the pool's final strip, number and referee.
func TestPoolBoutsCreatedDuringAnEditMatchThePool(t *testing.T) {
	app := testkit.GetDBTestApp(t)
	poolID := createPool(t, app, 94)

	const creates = 5
	bodies := make([]map[string]any, creates)
	var wg sync.WaitGroup
	for i := range creates {
		wg.Go(func() {
			bodies[i] = send(t, app, testkit.POST, "/api/v1/bouts", poolBoutBody(poolID), http.StatusCreated)
		})
	}
	wg.Go(func() {
		send(t, app, testkit.PATCH, "/api/v1/pools/"+poolID, map[string]any{
			"number": 95, "strip": "Strip 11", "referee_id": samRivera,
		}, http.StatusOK)
	})
	wg.Wait()

	for _, body := range bodies {
		id, ok := body["id"].(string)
		if !ok {
			continue
		}
		route := "/api/v1/bouts/" + id
		t.Cleanup(func() { send(t, app, testkit.DELETE, route, nil, http.StatusNoContent) })

		stored := send(t, app, testkit.GET, route, nil, http.StatusOK)
		assert.Equal(t, "Strip 11", stored["location"], id)
		assert.Equal(t, float64(95), stored["group_number"], id)
		assert.Equal(t, samRivera, stored["referee_id"], id)
	}
}

// createPool seats Sofia, Lena, Mei and Zara in a new pool of the upcoming Women's
// Foil stage, which creates the pool's six round-robin bouts at slots 1 to 6.
func createPool(t *testing.T, app *fiber.App, number int) string {
	t.Helper()
	poolCreateCheckInAll(t, app, authHeaders(t, uuid.MustParse(alexMorgan)))

	created := send(t, app, testkit.POST, "/api/v1/pools", map[string]any{"pools": []map[string]any{{
		"pool_stage_id": poolCreateStageID, "number": number, "strip": "Strip 9", "referee_id": jordanLee,
		"fencers": []string{sofiaRusso, lenaFisher, meiTanaka, zaraAhmed},
	}}}, http.StatusCreated)
	pools, ok := created["data"].([]any)
	require.True(t, ok && len(pools) == 1, "create returned no pool: %v", created)
	id := createdID(t, pools[0].(map[string]any))

	// bouts.pool_id is RESTRICT, so the pool's own bouts go first.
	t.Cleanup(func() {
		// Starting a bout started this pool and its shared stage, which would refuse the delete.
		_, _, db := testkit.GetDBAndCacheTestApp(t)
		require.NoError(t, db.Exec("UPDATE pools SET started_at = NULL, completed_at = NULL WHERE id = ?", id).Error)
		require.NoError(t, db.Exec("UPDATE pool_stages SET status = 'upcoming', started_at = NULL WHERE id = ?", poolCreateStageID).Error)
		headers := authHeaders(t, uuid.MustParse(alexMorgan))
		for _, boutID := range poolCreateListIDs(t, app, headers, "/api/v1/bouts", "pool_id", id) {
			send(t, app, testkit.DELETE, "/api/v1/bouts/"+boutID, nil, http.StatusNoContent)
		}
		send(t, app, testkit.DELETE, "/api/v1/pools/"+id, nil, http.StatusNoContent)
	})

	return id
}

func createDoubleTouchBout(t *testing.T, app *fiber.App) string {
	t.Helper()

	body := poolBoutBody(doubleTouchEpeePool)
	body["competitor_1_id"], body["competitor_2_id"] = mayaChen, liamOBrien
	route := "/api/v1/bouts/" + createdID(t, send(t, app, testkit.POST, "/api/v1/bouts", body, http.StatusCreated))
	t.Cleanup(func() { send(t, app, testkit.DELETE, route, nil, http.StatusNoContent) })

	return route
}

func createPoolBout(t *testing.T, app *fiber.App, poolID string) string {
	t.Helper()

	route := "/api/v1/bouts/" + createdID(t, send(t, app, testkit.POST, "/api/v1/bouts", poolBoutBody(poolID), http.StatusCreated))
	t.Cleanup(func() { send(t, app, testkit.DELETE, route, nil, http.StatusNoContent) })

	return route
}

func poolBoutBody(poolID string) map[string]any {
	return map[string]any{
		"tournament_id": fallOpen2026, "pool_id": poolID, "referee_id": jordanLee,
		"competitor_1_id": sofiaRusso, "competitor_2_id": lenaFisher,
		"points_to_win": 5, "location": "Strip 9", "group_number": 90,
	}
}

func createdID(t *testing.T, body map[string]any) string {
	t.Helper()

	id, ok := body["id"].(string)
	require.True(t, ok, "create returned no id: %v", body)

	return id
}

func send(t *testing.T, app *fiber.App, method testkit.HTTPMethod, route string, body any, wantStatus int) map[string]any {
	t.Helper()

	return sendAs(t, app, alexMorgan, method, route, body, wantStatus)
}

func sendAs(
	t *testing.T, app *fiber.App, caller string, method testkit.HTTPMethod, route string, body any, wantStatus int,
) map[string]any {
	t.Helper()

	return testkit.New(t).
		Request(testkit.Request{
			App: app, Route: route, Method: method, Body: body,
			Headers: authHeaders(t, uuid.MustParse(caller)),
		}).
		AssertStatus(wantStatus).
		GetBody()
}
