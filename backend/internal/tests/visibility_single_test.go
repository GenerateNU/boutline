package tests

import (
	"net/http"
	"strconv"
	"strings"
	"testing"

	"boutline/internal/tests/testkit"
)

// The cache-backed app is the production wiring, and callers are ordered with
// the permitted ones first so a response cached for them would show up as a
// leak to the hidden callers that follow.
func TestSingleReadsHideUnlistedTournaments(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	staffID := insertVisibilityStaff(t, db)
	f := insertVisibilityFixture(t, db, "private", randomJoinCode(), staffID, "ZZ")
	otherCode := randomJoinCode()
	staff := authHeaders(t, staffID)

	callers := []struct {
		name    string
		headers map[string]string
		status  int
	}{
		{"staff member", staff, http.StatusOK},
		{"unlocked with the code", unlockCookie(f.code), http.StatusOK},
		{"unlocked with a lowercase code among junk", unlockCookie(strings.ToLower(f.code) + ".zz--junk.!!"), http.StatusOK},
		{"anonymous", nil, http.StatusNotFound},
		{"unlocked with another tournament's code", unlockCookie(otherCode), http.StatusNotFound},
	}

	routes := []struct{ name, path string }{
		{"tournament", "/tournaments/" + f.tournamentID.String()},
		{"tournament users", "/tournaments/" + f.tournamentID.String() + "/users"},
		{"tournament teams", "/tournaments/" + f.tournamentID.String() + "/teams"},
		{"competitor", "/competitors/" + f.competitorID.String()},
		{"competitor bouts", "/competitors/" + f.competitorID.String() + "/bouts"},
		{"competitor events", "/competitors/" + f.competitorID.String() + "/events"},
		{"bout", "/bouts/" + f.boutID.String()},
		{"scoring", "/scoring/" + strconv.FormatInt(f.scoringID, 10)},
		{"scoring by match", "/scoring/match/" + f.boutID.String()},
		{"scoring history", "/scoring/match/" + f.boutID.String() + "/history"},
		{"event", "/events/" + f.eventID.String()},
		{"tableau", "/events/" + f.eventID.String() + "/tableau"},
		{"event results", "/events/" + f.eventID.String() + "/results"},
		{"pool stage results", "/events/" + f.eventID.String() + "/pool-stage-results"},
		{"pool stage", "/pool-stages/" + f.stageID.String()},
		{"pool", "/pools/" + f.poolID.String()},
		{"pool sheet", "/pool-sheets/" + f.poolID.String()},
		{"direct elimination", "/direct-eliminations/" + f.deID.String()},
	}

	for _, route := range routes {
		for _, caller := range callers {
			t.Run(route.name+"/"+caller.name, func(t *testing.T) {
				testkit.New(t).
					Request(testkit.Request{App: app, Route: "/api/v1" + route.path, Headers: caller.headers}).
					AssertStatus(caller.status)
			})
		}
	}
}

func TestRoleLookupIsExemptFromVisibility(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	f := insertVisibilityFixture(t, db, "private", randomJoinCode(), insertVisibilityStaff(t, db), "ZZ")

	testkit.New(t).
		Request(testkit.Request{App: app, Route: "/api/v1/tournaments/" + f.tournamentID.String() + "/role"}).
		AssertStatus(http.StatusOK)
}
