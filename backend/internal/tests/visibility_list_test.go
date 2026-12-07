package tests

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// Each route is narrowed to the fixture so its total is exact: a caller who may
// see the tournament gets want rows, any other caller gets none, and the total
// counts the same rows the page does.
func TestListReadsHideUnlistedTournaments(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	staffID := insertVisibilityStaff(t, db)
	f := insertVisibilityFixture(t, db, "private", randomJoinCode(), staffID, "ZZ")
	public := insertVisibilityFixture(t, db, "public", randomJoinCode(), insertVisibilityStaff(t, db), "ZY")
	otherCode := randomJoinCode()
	staff := authHeaders(t, staffID)

	callers := []struct {
		name    string
		headers map[string]string
		visible bool
	}{
		{"staff member", staff, true},
		{"unlocked with the code", unlockCookie(f.code), true},
		{"unlocked with a lowercase code among junk", unlockCookie(strings.ToLower(f.code) + ".zz--junk.!!"), true},
		{"anonymous", nil, false},
		{"unlocked with another tournament's code", unlockCookie(otherCode), false},
	}

	type listRoute struct {
		name   string
		path   string
		query  map[string]string
		marker string
		want   int
	}
	routesFor := func(f visibilityFixture) []listRoute {
		return []listRoute{
			{"tournaments", "/tournaments", map[string]string{"q": f.tournamentTag}, f.tournamentID.String(), 1},
			{"countries", "/countries", nil, `"` + f.country + `"`, 1},
			{"competitors by name", "/competitors", map[string]string{"q": f.competitor}, f.competitorID.String(), 1},
			{"competitors by tournament", "/competitors", map[string]string{"tournament_id": f.tournamentID.String()}, f.competitorID.String(), 2},
			{"clubs", "/clubs", map[string]string{"q": f.club}, f.club, 1},
			{"bouts", "/bouts", map[string]string{"tournament_id": f.tournamentID.String()}, f.boutID.String(), 1},
			{"events", "/events", map[string]string{"tournament_id": f.tournamentID.String()}, f.eventID.String(), 1},
			{"pool stages", "/pool-stages", map[string]string{"event_id": f.eventID.String()}, f.stageID.String(), 1},
			{"pools", "/pools", map[string]string{"pool_stage_id": f.stageID.String()}, f.poolID.String(), 1},
			{"pool sheets", "/pool-sheets", map[string]string{"event_id": f.eventID.String()}, f.poolID.String(), 1},
			{"direct eliminations", "/direct-eliminations", map[string]string{"event_id": f.eventID.String()}, f.deID.String(), 1},
			{"a user's tournaments", "/users/" + f.staffID.String() + "/tournaments", nil, f.tournamentID.String(), 1},
		}
	}

	list := func(t *testing.T, r listRoute, headers map[string]string) map[string]any {
		t.Helper()

		query := map[string]string{"limit": "100"}
		for k, v := range r.query {
			query[k] = v
		}
		return testkit.New(t).
			Request(testkit.Request{App: app, Route: "/api/v1" + r.path, Query: query, Headers: headers}).
			AssertStatus(http.StatusOK).
			GetBody()
	}

	assertRows := func(t *testing.T, body map[string]any, r listRoute, want int) {
		t.Helper()

		rows, err := json.Marshal(body["data"])
		require.NoError(t, err)
		if want == 0 {
			assert.NotContains(t, string(rows), r.marker)
		} else {
			assert.Contains(t, string(rows), r.marker)
		}
		if total, ok := body["total"].(float64); ok && r.path != "/countries" {
			assert.EqualValues(t, want, total, "total")
		}
	}

	for _, r := range routesFor(f) {
		for _, caller := range callers {
			t.Run(r.name+"/"+caller.name, func(t *testing.T) {
				want := 0
				if caller.visible {
					want = r.want
				}
				assertRows(t, list(t, r, caller.headers), r, want)
			})
		}
	}

	t.Run("a public tournament's rows stay listed for anyone", func(t *testing.T) {
		for _, r := range routesFor(public) {
			t.Run(r.name, func(t *testing.T) {
				assertRows(t, list(t, r, nil), r, r.want)
			})
		}
	})

	t.Run("mine lists a staff member's private tournament", func(t *testing.T) {
		mine := listRoute{"tournaments", "/tournaments", map[string]string{"mine": "true", "q": f.tournamentTag}, f.tournamentID.String(), 1}
		assertRows(t, list(t, mine, staff), mine, 1)
	})
}
