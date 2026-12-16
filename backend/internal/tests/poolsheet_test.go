package tests

import (
	"encoding/json"
	"fmt"
	"maps"
	"net/http"
	"testing"

	"boutline/internal/features/pool"
	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func seedCompetitorID(n int) string {
	return fmt.Sprintf("d0000000-0000-4000-8000-%012d", n)
}

func seedStanding(place, victories, matches, scored, received int) pool.PoolStanding {
	standing := pool.PoolStanding{
		Place:           place,
		Victories:       victories,
		Matches:         matches,
		TouchesScored:   scored,
		TouchesReceived: received,
		Indicator:       scored - received,
	}
	if matches > 0 {
		standing.VictoryRatio = float64(victories) / float64(matches)
	}

	return standing
}

// Exercises the pool sheet's aggregate SQL against seeds/seed.sql over a real
// Postgres connection: the SUM ... FILTER scores, the revoked-touch exclusion,
// fencers derived from the pool's bouts, and the fencer and bout ordering that
// a fake repository cannot check.
func TestPoolSheetsAgainstRealDatabase(t *testing.T) {
	app := testkit.GetDBTestApp(t)
	const (
		fallOpenEpee = "c0000000-0000-4000-8000-000000000001"
		pool1ID      = "f1000000-0000-4000-8000-000000000001"
		pool2ID      = "f1000000-0000-4000-8000-000000000002"
		activeBoutID = "e0000000-0000-4000-8000-000000000005"
	)

	listed := testkit.New(t).
		Request(testkit.Request{
			App:    app,
			Route:  "/api/v1/pool-sheets",
			Method: testkit.GET,
			Query:  map[string]string{"event_id": fallOpenEpee, "limit": "100"},
		}).
		AssertStatus(http.StatusOK)

	raw, err := json.Marshal(listed.GetBody())
	require.NoError(t, err)
	var body pool.PoolSheetListBody
	require.NoError(t, json.Unmarshal(raw, &body))

	require.EqualValues(t, 6, body.Total)
	require.Len(t, body.Data, 6)

	pool1 := body.Data[0]
	assert.Equal(t, pool1ID, pool1.ID)
	assert.Equal(t, 1, pool1.Number)
	require.NotNil(t, pool1.Strip)
	assert.Equal(t, "Strip 1", *pool1.Strip)
	assert.Equal(t, pool.PoolSheetStatusActive, pool1.Status)

	tests := []struct {
		name      string
		pool      pool.PoolSheetResponse
		standings []pool.PoolStanding // in position order
		firstID   int
	}{
		{
			name: "pool 1",
			pool: body.Data[0],
			standings: []pool.PoolStanding{
				seedStanding(1, 2, 2, 10, 6),
				seedStanding(4, 0, 2, 4, 10),
				seedStanding(2, 1, 2, 9, 8),
				seedStanding(3, 1, 2, 8, 7),
			},
			firstID: 1,
		},
		{
			name: "pool 2",
			pool: body.Data[1],
			standings: []pool.PoolStanding{
				seedStanding(1, 1, 1, 5, 1),
				seedStanding(4, 0, 1, 1, 5),
				seedStanding(3, 0, 1, 4, 5),
				seedStanding(2, 1, 1, 5, 4),
			},
			firstID: 5,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			require.Len(t, tt.pool.Fencers, len(tt.standings))
			for i, want := range tt.standings {
				fencer := tt.pool.Fencers[i]
				assert.Equal(t, seedCompetitorID(tt.firstID+i), fencer.CompetitorID)
				assert.Equal(t, i+1, fencer.Position)
				assert.Equal(t, want, fencer.Standing, "competitor %s", fencer.CompetitorID)
			}
		})
	}

	t.Run("bouts follow their slots", func(t *testing.T) {
		for _, pool := range []struct {
			sheet   pool.PoolSheetResponse
			firstID int
		}{{body.Data[0], 1}, {body.Data[1], 7}, {body.Data[2], 22}, {body.Data[3], 28}, {body.Data[4], 34}, {body.Data[5], 40}} {
			require.Len(t, pool.sheet.Bouts, 6)
			for i, bout := range pool.sheet.Bouts {
				assert.Equal(t, fmt.Sprintf("e0000000-0000-4000-8000-%012d", pool.firstID+i), bout.ID)
				assert.Equal(t, i+1, bout.Slot)
			}
		}
	})

	t.Run("an active bout has no winner", func(t *testing.T) {
		for _, bout := range pool1.Bouts {
			if bout.ID == activeBoutID {
				assert.Nil(t, bout.WinnerID)
				return
			}
		}
		t.Fatalf("bout %s missing from pool 1", activeBoutID)
	})

	t.Run("fetches a single pool sheet", func(t *testing.T) {
		testkit.New(t).
			Request(testkit.Request{App: app, Route: "/api/v1/pool-sheets/" + pool2ID, Method: testkit.GET}).
			AssertStatus(http.StatusOK).
			AssertField("number", float64(2))
	})

	t.Run("fetches pinned pools by ids without an event", func(t *testing.T) {
		testkit.New(t).
			Request(testkit.Request{
				App:    app,
				Route:  "/api/v1/pool-sheets",
				Method: testkit.GET,
				Query:  map[string]string{"ids": pool2ID + "," + uuid.NewString()},
			}).
			AssertStatus(http.StatusOK).
			AssertField("total", float64(1))
	})

	t.Run("counts a pool pinned twice once", func(t *testing.T) {
		body := testkit.New(t).
			Request(testkit.Request{
				App:    app,
				Route:  "/api/v1/pool-sheets",
				Method: testkit.GET,
				Query:  map[string]string{"ids": pool2ID + "," + pool2ID},
			}).
			AssertStatus(http.StatusOK).
			AssertField("total", float64(1)).
			GetBody()

		data, ok := body["data"].([]any)
		require.True(t, ok, "data is not a list: %v", body)
		assert.Len(t, data, 1)
	})

	listNumbers := func(t *testing.T, query map[string]string) (pool.PoolSheetListBody, []int) {
		t.Helper()

		query["event_id"] = fallOpenEpee
		got := testkit.New(t).
			Request(testkit.Request{App: app, Route: "/api/v1/pool-sheets", Method: testkit.GET, Query: query}).
			AssertStatus(http.StatusOK).
			GetBody()
		raw, err := json.Marshal(got)
		require.NoError(t, err)
		var parsed pool.PoolSheetListBody
		require.NoError(t, json.Unmarshal(raw, &parsed))

		numbers := make([]int, 0, len(parsed.Data))
		for _, sheet := range parsed.Data {
			numbers = append(numbers, sheet.Number)
		}

		return parsed, numbers
	}

	filterTests := []struct {
		name        string
		query       map[string]string
		wantNumbers []int
	}{
		{name: "default sort is stage then pool number", query: map[string]string{}, wantNumbers: []int{1, 2, 3, 4, 5, 6}},
		{name: "q matches a fencer name", query: map[string]string{"q": "Sato"}, wantNumbers: []int{2}},
		{name: "q matches a pool title", query: map[string]string{"q": "pool 1"}, wantNumbers: []int{1}},
		{name: "q matches a strip in the title", query: map[string]string{"q": "Strip 2"}, wantNumbers: []int{2}},
		{name: "q matches a club", query: map[string]string{"q": "Allez"}, wantNumbers: []int{3, 4, 5, 6}},
		{name: "fencer is a case-insensitive substring of the full name", query: map[string]string{"fencer": "aya che"}, wantNumbers: []int{1}},
		{name: "club filter", query: map[string]string{"club": "allez"}, wantNumbers: []int{3, 4, 5, 6}},
		{name: "club filter with no match", query: map[string]string{"club": "Tokyo"}, wantNumbers: []int{}},
		{name: "fencer and club must hold for the same pool", query: map[string]string{"fencer": "Hana", "club": "Boston"}, wantNumbers: []int{2}},
		{name: "status active", query: map[string]string{"status": "active"}, wantNumbers: []int{1, 2, 5, 6}},
		{name: "status ended", query: map[string]string{"status": "ended"}, wantNumbers: []int{3, 4}},
		{name: "status upcoming", query: map[string]string{"status": "upcoming"}, wantNumbers: []int{}},
		{name: "number", query: map[string]string{"number": "2"}, wantNumbers: []int{2}},
		{name: "start_time sort breaks ties by number", query: map[string]string{"sort": "start_time"}, wantNumbers: []int{1, 2, 3, 4, 5, 6}},
		{name: "strip sort", query: map[string]string{"sort": "strip"}, wantNumbers: []int{1, 2, 3, 4, 5, 6}},
		{name: "q intersects ids", query: map[string]string{"q": "Sato", "ids": pool1ID}, wantNumbers: []int{}},
	}

	for _, tt := range filterTests {
		t.Run(tt.name, func(t *testing.T) {
			body, numbers := listNumbers(t, maps.Clone(tt.query))

			assert.Equal(t, tt.wantNumbers, numbers)
			assert.EqualValues(t, len(tt.wantNumbers), body.Total)
		})
	}

	t.Run("options ignore the filters and the page", func(t *testing.T) {
		body, _ := listNumbers(t, map[string]string{"q": "Sato", "limit": "1"})

		assert.EqualValues(t, 1, body.Total)
		assert.Equal(t, []int{1, 2, 3, 4, 5, 6}, body.Options.PoolNumbers)
		assert.Equal(t, []string{"Allez Fencing", "Boston Fencing Club", "Cambridge FC", "Northeastern Fencing"}, body.Options.Clubs)
		assert.Len(t, body.Options.Fencers, 24)
		assert.Equal(t, "Aisha Rahman", body.Options.Fencers[0])
	})

	t.Run("options are empty past the first page", func(t *testing.T) {
		body, _ := listNumbers(t, map[string]string{"limit": "1", "offset": "1"})

		assert.Equal(t, []int{}, body.Options.PoolNumbers)
		assert.Equal(t, []string{}, body.Options.Fencers)
		assert.Equal(t, []string{}, body.Options.Clubs)
	})

	t.Run("an unknown pool is not found", func(t *testing.T) {
		testkit.New(t).
			Request(testkit.Request{App: app, Route: "/api/v1/pool-sheets/" + uuid.NewString(), Method: testkit.GET}).
			AssertStatus(http.StatusNotFound)
	})
}

// A competitor with a primary club and no team still has that club on the sheet.
func TestPoolSheetsClubFallsBackToPrimaryClub(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	const (
		fallOpenEpee = "c0000000-0000-4000-8000-000000000001"
		mayaChen     = "d0000000-0000-4000-8000-000000000001"
		club         = "Brookline Blades"
	)

	require.NoError(t, db.Exec("UPDATE competitors SET team = '', primary_club = ? WHERE id = ?", club, mayaChen).Error)
	t.Cleanup(func() {
		require.NoError(t, db.Exec(
			"UPDATE competitors SET team = 'Boston Fencing Club', primary_club = 'Boston Fencing Club' WHERE id = ?",
			mayaChen).Error)
	})

	list := func(t *testing.T, query map[string]string) pool.PoolSheetListBody {
		t.Helper()

		query["event_id"] = fallOpenEpee
		got := testkit.New(t).
			Request(testkit.Request{App: app, Route: "/api/v1/pool-sheets", Method: testkit.GET, Query: query}).
			AssertStatus(http.StatusOK).
			GetBody()
		raw, err := json.Marshal(got)
		require.NoError(t, err)
		var parsed pool.PoolSheetListBody
		require.NoError(t, json.Unmarshal(raw, &parsed))

		return parsed
	}

	tests := []struct {
		name  string
		query map[string]string
	}{
		{name: "club filter", query: map[string]string{"club": "brookline"}},
		{name: "q", query: map[string]string{"q": "Brookline"}},
		{name: "fencer as Last First", query: map[string]string{"fencer": "Chen Maya"}},
		{name: "fencer as Last, First", query: map[string]string{"fencer": "chen, maya"}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			body := list(t, maps.Clone(tt.query))

			require.EqualValues(t, 1, body.Total)
			assert.Equal(t, 1, body.Data[0].Number)
		})
	}

	t.Run("the fencer card and the clubs option show the primary club", func(t *testing.T) {
		body := list(t, map[string]string{})

		require.NotEmpty(t, body.Data[0].Fencers)
		assert.Equal(t, mayaChen, body.Data[0].Fencers[0].CompetitorID)
		assert.Equal(t, club, body.Data[0].Fencers[0].Team)
		assert.Contains(t, body.Options.Clubs, club)
	})
}
