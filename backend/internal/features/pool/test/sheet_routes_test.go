package test

import (
	"net/http"
	"strings"
	"testing"

	"boutline/internal/features/pool"

	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const poolSheetsPath = "/api/v1/pool-sheets"

func newSheetTestAPI(t *testing.T) humatest.TestAPI {
	t.Helper()

	_, api := humatest.New(t)
	pool.RegisterPoolSheetService(api, newSheetService(seededSheetRepository()))

	return api
}

func TestListPoolSheetsEndpoint(t *testing.T) {
	t.Parallel()

	t.Run("serialises the sheet with snake_case keys", func(t *testing.T) {
		t.Parallel()

		resp := newSheetTestAPI(t).Get(poolSheetsPath + "?event_id=" + sheetEventID.String())
		require.Equal(t, http.StatusOK, resp.Code)

		body := decodeBody(t, resp.Body.Bytes())
		assert.EqualValues(t, 3, body["total"])

		data, ok := body["data"].([]any)
		require.True(t, ok)
		require.Len(t, data, 3)

		pool1, ok := data[0].(map[string]any)
		require.True(t, ok)
		assert.Equal(t, "active", pool1["status"])
		assert.Equal(t, sheetEventID.String(), pool1["event_id"])
		assert.Equal(t, "Strip 1", pool1["strip"])

		fencers, ok := pool1["fencers"].([]any)
		require.True(t, ok)
		standing, ok := fencers[0].(map[string]any)["standing"].(map[string]any)
		require.True(t, ok)
		assert.EqualValues(t, 1, standing["victory_ratio"])
		assert.EqualValues(t, 1, standing["place"])

		bouts, ok := pool1["bouts"].([]any)
		require.True(t, ok)
		ended, active := bouts[0].(map[string]any), bouts[4].(map[string]any)
		assert.EqualValues(t, 5, ended["competitor_1_score"])
		assert.Equal(t, float64(1), ended["slot"])
		assert.Equal(t, competitorID(1).String(), ended["winner_id"])
		assert.Contains(t, active, "winner_id")
		assert.Nil(t, active["winner_id"])

	})

	t.Run("serialises options as arrays and total over the filters", func(t *testing.T) {
		t.Parallel()

		resp := newSheetTestAPI(t).Get(poolSheetsPath + "?event_id=" + sheetEventID.String() + "&status=ended")
		require.Equal(t, http.StatusOK, resp.Code)

		body := decodeBody(t, resp.Body.Bytes())
		assert.EqualValues(t, 1, body["total"])
		options, ok := body["options"].(map[string]any)
		require.True(t, ok)
		assert.Equal(t, []any{float64(1), float64(2), float64(3)}, options["pool_numbers"])
		assert.Len(t, options["fencers"], 8)
		assert.Equal(t, []any{"Boston Fencing Club"}, options["clubs"])
	})

	t.Run("an empty pool serialises fencers and bouts as empty arrays", func(t *testing.T) {
		t.Parallel()

		resp := newSheetTestAPI(t).Get(poolSheetsPath + "?event_id=" + sheetEventID.String())
		require.Equal(t, http.StatusOK, resp.Code)

		data, ok := decodeBody(t, resp.Body.Bytes())["data"].([]any)
		require.True(t, ok)
		empty, ok := data[2].(map[string]any)
		require.True(t, ok)
		assert.Equal(t, []any{}, empty["fencers"])
		assert.Equal(t, []any{}, empty["bouts"])
	})

	tests := []struct {
		name       string
		query      string
		wantStatus int
	}{
		{name: "lists the named pools without an event_id", query: "?ids=" + sheetPool2ID.String(), wantStatus: http.StatusOK},
		{name: "rejects a request with no selector", query: "", wantStatus: http.StatusBadRequest},
		{name: "lists a tournament's pools", query: "?tournament_id=" + sheetTournamentID.String(), wantStatus: http.StatusOK},
		{name: "rejects a malformed tournament_id", query: "?tournament_id=nope", wantStatus: http.StatusBadRequest},
		{name: "rejects tournament_id with event_id", query: "?tournament_id=" + sheetTournamentID.String() + "&event_id=" + sheetEventID.String(), wantStatus: http.StatusBadRequest},
		{name: "rejects a malformed ids filter", query: "?ids=nope", wantStatus: http.StatusBadRequest},
		{name: "rejects a limit above the maximum", query: "?event_id=" + sheetEventID.String() + "&limit=500", wantStatus: http.StatusUnprocessableEntity},
		{name: "accepts every filter and a sort", query: "?event_id=" + sheetEventID.String() + "&q=maya&fencer=maya&club=boston&status=active&number=1&sort=strip", wantStatus: http.StatusOK},
		{name: "rejects an unknown status", query: "?event_id=" + sheetEventID.String() + "&status=paused", wantStatus: http.StatusUnprocessableEntity},
		{name: "rejects an unknown sort", query: "?event_id=" + sheetEventID.String() + "&sort=rating", wantStatus: http.StatusUnprocessableEntity},
		{name: "rejects a zero number", query: "?event_id=" + sheetEventID.String() + "&number=0", wantStatus: http.StatusUnprocessableEntity},
		{name: "rejects a negative number", query: "?event_id=" + sheetEventID.String() + "&number=-1", wantStatus: http.StatusUnprocessableEntity},
		{name: "rejects a q over 120 characters", query: "?event_id=" + sheetEventID.String() + "&q=" + strings.Repeat("a", 121), wantStatus: http.StatusUnprocessableEntity},
		{name: "accepts a fencer at the longest full name", query: "?event_id=" + sheetEventID.String() + "&fencer=" + strings.Repeat("a", 242), wantStatus: http.StatusOK},
		{name: "rejects a fencer over 242 characters", query: "?event_id=" + sheetEventID.String() + "&fencer=" + strings.Repeat("a", 243), wantStatus: http.StatusUnprocessableEntity},
		{name: "rejects more than 100 ids", query: "?ids=" + sheetIDList(pool.PoolSheetMaxIDs+1), wantStatus: http.StatusBadRequest},
		{name: "rejects a malformed event_id", query: "?event_id=nope", wantStatus: http.StatusBadRequest},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			assert.Equal(t, tt.wantStatus, newSheetTestAPI(t).Get(poolSheetsPath+tt.query).Code)
		})
	}
}

func TestGetPoolSheetEndpoint(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		id         string
		wantStatus int
		wantNumber any
	}{
		{name: "returns the pool", id: sheetPool2ID.String(), wantStatus: http.StatusOK, wantNumber: float64(2)},
		{name: "unknown id is not found", id: uuid.New().String(), wantStatus: http.StatusNotFound},
		{name: "rejects a malformed id before the handler runs", id: "nope", wantStatus: http.StatusUnprocessableEntity},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			resp := newSheetTestAPI(t).Get(poolSheetsPath + "/" + tt.id)

			require.Equal(t, tt.wantStatus, resp.Code)
			if tt.wantStatus == http.StatusOK {
				body := decodeBody(t, resp.Body.Bytes())
				assert.Equal(t, tt.wantNumber, body["number"])
				assert.Equal(t, "ended", body["status"])
			}
		})
	}
}
