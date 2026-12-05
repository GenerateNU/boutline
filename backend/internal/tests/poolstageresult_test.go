package tests

import (
	"net/http"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// Exercises the pool stage result SQL against seeds/seed.sql: fencers and pool numbers
// derived from the stage's bouts, the club fallback, and the tableau entrant lookup
// on a direct elimination that has not been drawn.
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
	// Mixed Épée's two pools of four, mid-way through, ranked together.
	want := []result{
		{1, "Chen", "Boston Fencing Club", 1},
		{2, "Sato", "Northeastern Fencing", 2},
		{3, "Kowalski", nil, 2},
		{4, "Patel", "Cambridge FC", 1},
		{5, "Martinez", nil, 1},
		{6, "Okafor", "Cambridge FC", 2},
		{7, "Williams", "Boston Fencing Club", 2},
		{8, "O'Brien", "Northeastern Fencing", 1},
	}
	assertRows := func(t *testing.T, rows []map[string]any, want []result) {
		t.Helper()
		require.Len(t, rows, len(want))
		for i, w := range want {
			assert.EqualValues(t, w.place, rows[i]["place"], "row %d place", i)
			assert.Equal(t, w.last, rows[i]["last_name"], "row %d last name", i)
			assert.Equal(t, w.club, rows[i]["club"], "row %d club", i)
			assert.EqualValues(t, w.poolNumber, rows[i]["pool_number"], "row %d pool number", i)
			assert.Equal(t, "pending", rows[i]["status"], "row %d status", i)
		}
	}

	t.Run("ranks both pools of an active stage before the draw", func(t *testing.T) {
		body := getResults(t, mixedEpeeEventID, "", http.StatusOK).GetBody()

		assert.EqualValues(t, 8, body["total"])
		assertRows(t, asObjects(t, body["data"], "data"), want)
	})

	t.Run("filters by fuzzy name or club, pool and status, keeping overall places", func(t *testing.T) {
		tests := []struct {
			name      string
			query     string
			want      []result
			wantTotal int
		}{
			{"name", "?q=sato", []result{want[1]}, 1},
			{"club", "?q=boston", []result{want[0], want[6]}, 2},
			{"pool", "?pool=2", []result{want[1], want[2], want[5], want[6]}, 4},
			{"status with no rows", "?status=eliminated", nil, 0},
		}

		for _, tt := range tests {
			t.Run(tt.name, func(t *testing.T) {
				body := getResults(t, mixedEpeeEventID, tt.query, http.StatusOK).GetBody()

				assert.EqualValues(t, tt.wantTotal, body["total"])
				assertRows(t, asObjects(t, body["data"], "data"), tt.want)
				assert.Equal(t, []any{"pending"}, body["options"].(map[string]any)["statuses"])
				assert.Equal(t, []any{float64(1), float64(2)}, body["options"].(map[string]any)["pool_numbers"])
			})
		}
	})

	t.Run("rejects invalid filters", func(t *testing.T) {
		for _, query := range []string{"?pool=0", "?status=bogus"} {
			getResults(t, mixedEpeeEventID, query, http.StatusUnprocessableEntity)
		}
	})

	t.Run("event with no pool stage has no results", func(t *testing.T) {
		getResults(t, openEpeeEventID, "", http.StatusOK).
			AssertField("data", []any{})
	})

	t.Run("unknown event is not found", func(t *testing.T) {
		getResults(t, uuid.NewString(), "", http.StatusNotFound)
	})
}
