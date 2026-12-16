package tests

import (
	"net/http"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/gofiber/fiber/v2"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func resetDemo(t *testing.T, app *fiber.App, id, scenario string) map[string]any {
	t.Helper()

	return send(t, app, testkit.PUT, demoTournamentsRoute+"/"+id+"/scenario", map[string]any{"scenario": scenario}, http.StatusOK)
}

const demoTournamentsRoute = "/api/v1/demo/tournaments"

func TestDemoResetToTheFinalKeepsTheTournament(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	created := createDemo(t, app, db, "pools_one_left")
	id := created["tournament_id"].(string)
	oldBout := created["focus"].(map[string]any)["bout_id"].(string)

	before := send(t, app, testkit.GET, demoTournamentsRoute+"/"+id, nil, http.StatusOK)
	assert.Equal(t, "pools", before["stage"])
	assert.Equal(t, true, before["can_reset"])

	reset := resetDemo(t, app, id, "de_final")

	assert.Equal(t, id, reset["tournament_id"])
	assert.Equal(t, created["event_id"], reset["event_id"])
	assert.Equal(t, created["code"], reset["code"])
	after := send(t, app, testkit.GET, demoTournamentsRoute+"/"+id, nil, http.StatusOK)
	assert.Equal(t, "final", after["stage"])
	assert.Equal(t, reset["focus"].(map[string]any)["bout_id"], after["focus"].(map[string]any)["bout_id"])
	assert.Equal(t, 1, demoCount(t, db, `SELECT count(*) FROM bouts WHERE tournament_id = ? AND status <> 'ended'`, id))
	assert.Equal(t, 24, demoCount(t, db, "SELECT count(*) FROM competitors WHERE tournament_id = ?", id))
	send(t, app, testkit.GET, "/api/v1/bouts/"+oldBout, nil, http.StatusNotFound)
}

func TestDemoResetBackToCreated(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	created := createDemo(t, app, db, "de_started")
	id := created["tournament_id"].(string)

	resetDemo(t, app, id, "created")

	tournament := send(t, app, testkit.GET, "/api/v1/tournaments/"+id, nil, http.StatusOK)
	assert.Equal(t, "pending", tournament["status"])
	assert.Equal(t, 24, demoCount(t, db, "SELECT count(*) FROM competitors WHERE tournament_id = ?", id))
	assert.Zero(t, demoCount(t, db, `SELECT count(*) FROM pool_stages ps JOIN events e ON e.id = ps.event_id WHERE e.tournament_id = ?`, id))
	assert.Zero(t, demoCount(t, db, "SELECT count(*) FROM bouts WHERE tournament_id = ?", id))
	assert.Equal(t, "setup", send(t, app, testkit.GET, demoTournamentsRoute+"/"+id, nil, http.StatusOK)["stage"])
}

func TestDemoTournamentRefusals(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	created := createDemo(t, app, db, "created")
	id := created["tournament_id"].(string)

	send(t, app, testkit.GET, demoTournamentsRoute+"/"+alexMorgan, nil, http.StatusNotFound)
	sendAs(t, app, jordanLee, testkit.PUT, demoTournamentsRoute+"/"+id+"/scenario", map[string]any{"scenario": "de_final"}, http.StatusForbidden)

	state := sendAs(t, app, jordanLee, testkit.GET, demoTournamentsRoute+"/"+id, nil, http.StatusOK)
	assert.Equal(t, false, state["can_reset"])

	list := send(t, app, testkit.GET, demoTournamentsRoute+"?limit=20", nil, http.StatusOK)
	require.NotEmpty(t, list["data"])
}
