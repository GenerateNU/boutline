package tests

import (
	"encoding/json"
	"net/http"
	"strconv"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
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
	offStaff := authHeaders(t, insertVisibilityStaff(t, db))

	callers := []struct {
		name    string
		headers map[string]string
		status  int
	}{
		{"staff member", staff, http.StatusOK},
		{"unlocked with the code", unlockCookie(f.code), http.StatusOK},
		{"unlocked among junk cookies", junkUnlockCookies(f.code), http.StatusOK},
		{"anonymous", nil, http.StatusNotFound},
		{"signed in off the staff", offStaff, http.StatusNotFound},
		{"unlocked with another tournament's code", unlockCookie(otherCode), http.StatusNotFound},
	}

	for _, route := range singleReadRoutes(f) {
		for _, caller := range callers {
			t.Run(route.name+"/"+caller.name, func(t *testing.T) {
				testkit.New(t).
					Request(testkit.Request{App: app, Route: "/api/v1" + route.path, Headers: caller.headers}).
					AssertStatus(caller.status)
			})
		}
	}
}

func singleReadRoutes(f visibilityFixture) []struct{ name, path string } {
	return []struct{ name, path string }{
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
}

// Nothing ties a bout's competitors to its tournament, so a public competitor can
// hold a bout in a private tournament; only callers who may see that tournament
// get it in the competitor's bout list.
func TestCompetitorBoutsHideBoutsOfUnlistedTournaments(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	public := insertVisibilityFixture(t, db, "public", randomJoinCode(), insertVisibilityStaff(t, db), "ZY")
	staffID := insertVisibilityStaff(t, db)
	hidden := insertVisibilityFixture(t, db, "private", randomJoinCode(), staffID, "ZZ")

	hiddenBoutID := uuid.New()
	require.NoError(t, db.Exec(`INSERT INTO bouts (id, tournament_id, points_to_win, status, competitor_1_id, competitor_2_id, pool_id, slot, created_at, updated_at)
		VALUES (?, ?, 5, 'active', ?, ?, ?, 2, now(), now())`,
		hiddenBoutID, hidden.tournamentID, public.competitorID, hidden.competitorID, hidden.poolID).Error)

	callers := []struct {
		name    string
		headers map[string]string
		visible bool
	}{
		{"staff member", authHeaders(t, staffID), true},
		{"unlocked with the code", unlockCookie(hidden.code), true},
		{"anonymous", nil, false},
		{"unlocked with another tournament's code", unlockCookie(randomJoinCode()), false},
	}

	for _, caller := range callers {
		t.Run(caller.name, func(t *testing.T) {
			body := testkit.New(t).
				Request(testkit.Request{App: app, Route: "/api/v1/competitors/" + public.competitorID.String() + "/bouts", Headers: caller.headers}).
				AssertStatus(http.StatusOK).
				GetBody()
			rows, err := json.Marshal(body["data"])
			require.NoError(t, err)

			assert.Contains(t, string(rows), public.boutID.String())
			if caller.visible {
				assert.Contains(t, string(rows), hiddenBoutID.String())
			} else {
				assert.NotContains(t, string(rows), hiddenBoutID.String())
			}
		})
	}
}

func TestSingleReadsOfPublicTournamentsStayOpen(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	f := insertVisibilityFixture(t, db, "public", randomJoinCode(), insertVisibilityStaff(t, db), "ZY")

	for _, route := range singleReadRoutes(f) {
		t.Run(route.name, func(t *testing.T) {
			testkit.New(t).
				Request(testkit.Request{App: app, Route: "/api/v1" + route.path}).
				AssertStatus(http.StatusOK)
		})
	}
}

// Writes look the row up unscoped and check the role first, so a signed-in
// caller off the staff is refused rather than told the row does not exist.
func TestWritesOnHiddenTournamentsStayForbidden(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	f := insertVisibilityFixture(t, db, "private", randomJoinCode(), insertVisibilityStaff(t, db), "ZZ")
	offStaff := authHeaders(t, insertVisibilityStaff(t, db))

	tests := []struct{ name, path string }{
		{"delete event", "/events/" + f.eventID.String()},
		{"delete pool stage", "/pool-stages/" + f.stageID.String()},
		{"delete competitor", "/competitors/" + f.competitorID.String()},
		{"delete pool", "/pools/" + f.poolID.String()},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			testkit.New(t).
				Request(testkit.Request{App: app, Method: testkit.DELETE, Route: "/api/v1" + tt.path, Headers: offStaff}).
				AssertStatus(http.StatusForbidden)
		})
	}
}

func TestRoleLookupIsExemptFromVisibility(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	f := insertVisibilityFixture(t, db, "private", randomJoinCode(), insertVisibilityStaff(t, db), "ZZ")

	testkit.New(t).
		Request(testkit.Request{App: app, Route: "/api/v1/tournaments/" + f.tournamentID.String() + "/role"}).
		AssertStatus(http.StatusOK)
}
