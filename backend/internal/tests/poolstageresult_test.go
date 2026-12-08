package tests

import (
	"net/http"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// Spring Regional's Open Mixed Sabre is public and has no pool stage in seeds/seed.sql.
const springSabreEventID = "c0000000-0000-4000-8000-000000000101"

// Exercises the pool stage result SQL against seeds/seed.sql: fencers and pool numbers
// derived from the stage's bouts, the club fallback, and the tableau entrant lookup
// on direct eliminations drawn and not yet drawn.
func TestListPoolStageResults(t *testing.T) {
	app := testkit.GetDBTestApp(t)

	getResults := func(t *testing.T, eventID, query string, wantStatus int) *testkit.IntegrationTestBuilder {
		t.Helper()
		return testkit.New(t).
			Request(testkit.Request{
				App:    app,
				Route:  "/api/v1/events/" + eventID + "/pool-stage-results" + query,
				Method: testkit.GET,
			}).
			AssertStatus(wantStatus)
	}

	type result struct {
		place      int
		last       string
		club       any
		poolNumber int
	}
	// Senior Mixed Épée's six pools of four, mid-way through, ranked together.
	want := []result{
		{1, "Lindqvist", "Allez Fencing", 3},
		{2, "Rahman", nil, 6},
		{3, "Olsen", "Allez Fencing", 4},
		{4, "Kovacs", "Northeastern Fencing", 5},
		{5, "Chen", "Boston Fencing Club", 1},
		{6, "Sato", "Northeastern Fencing", 2},
		{7, "Kowalski", nil, 2},
		{8, "Moreau", "Cambridge FC", 4},
		{9, "Novak", "Boston Fencing Club", 3},
		{10, "Berg", "Allez Fencing", 6},
		{11, "Patel", "Cambridge FC", 1},
		{12, "Martinez", nil, 1},
		{13, "Petrova", "Cambridge FC", 5},
		{14, "Mori", "Northeastern Fencing", 3},
		{15, "Haddad", "Northeastern Fencing", 4},
		{16, "Silva", "Cambridge FC", 6},
		{17, "Okafor", "Cambridge FC", 2},
		{18, "Adeyemi", "Allez Fencing", 5},
		{19, "Williams", "Boston Fencing Club", 2},
		{20, "Ruiz", "Northeastern Fencing", 6},
		{21, "Lin", "Boston Fencing Club", 5},
		{22, "O'Brien", "Northeastern Fencing", 1},
		{23, "Dubois", "Cambridge FC", 3},
		{24, "Bauer", "Boston Fencing Club", 4},
	}
	assertRows := func(t *testing.T, rows []map[string]any, want []result, status string) {
		t.Helper()
		require.Len(t, rows, len(want))
		for i, w := range want {
			assert.EqualValues(t, w.place, rows[i]["place"], "row %d place", i)
			assert.Equal(t, w.last, rows[i]["last_name"], "row %d last name", i)
			assert.Equal(t, w.club, rows[i]["club"], "row %d club", i)
			assert.EqualValues(t, w.poolNumber, rows[i]["pool_number"], "row %d pool number", i)
			assert.Equal(t, status, rows[i]["status"], "row %d status", i)
		}
	}

	t.Run("ranks every pool of an active stage before the draw", func(t *testing.T) {
		body := getResults(t, mixedEpeeEventID, "", http.StatusOK).GetBody()

		assertRows(t, asObjects(t, body["data"], "data"), want, "pending")
	})

	t.Run("filters by fuzzy name or club, pool and status, keeping overall places", func(t *testing.T) {
		tests := []struct {
			name  string
			query string
			want  []result
		}{
			{"name", "?q=sato", []result{want[5]}},
			{"club", "?q=boston", []result{want[4], want[8], want[18], want[20], want[23]}},
			{"pool", "?pool=2", []result{want[5], want[6], want[16], want[18]}},
			{"status with no rows", "?status=eliminated", nil},
		}

		for _, tt := range tests {
			t.Run(tt.name, func(t *testing.T) {
				body := getResults(t, mixedEpeeEventID, tt.query, http.StatusOK).GetBody()

				assertRows(t, asObjects(t, body["data"], "data"), tt.want, "pending")
				assert.Equal(t, []any{"pending"}, body["options"].(map[string]any)["statuses"])
				assert.Equal(t, []any{float64(1), float64(2), float64(3), float64(4), float64(5), float64(6)}, body["options"].(map[string]any)["pool_numbers"])
			})
		}
	})

	t.Run("rejects invalid filters", func(t *testing.T) {
		for _, query := range []string{"?pool=0", "?status=bogus"} {
			getResults(t, mixedEpeeEventID, query, http.StatusUnprocessableEntity)
		}
	})

	t.Run("an ended stage marks every tableau entrant advanced", func(t *testing.T) {
		body := getResults(t, openEpeeEventID, "", http.StatusOK).GetBody()

		assertRows(t, asObjects(t, body["data"], "data"), []result{
			{1, "Chen", "Boston Fencing Club", 1},
			{2, "Sato", "Northeastern Fencing", 1},
			{3, "Rossi", "Boston Fencing Club", 1},
			{4, "Tanaka", "Northeastern Fencing", 1},
		}, "advanced")
	})

	t.Run("event with no pool stage has no results", func(t *testing.T) {
		getResults(t, springSabreEventID, "", http.StatusOK).
			AssertField("data", []any{})
	})

	t.Run("unknown event is not found", func(t *testing.T) {
		getResults(t, uuid.NewString(), "", http.StatusNotFound)
	})
}
