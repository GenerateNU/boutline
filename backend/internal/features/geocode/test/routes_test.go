package test

import (
	"encoding/json"
	"net/http"
	"testing"

	"boutline/internal/features/geocode"

	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func newTestAPI(t *testing.T, geocoder geocode.Geocoder) humatest.TestAPI {
	t.Helper()

	_, api := humatest.New(t)
	geocode.RegisterLocationService(api, geocode.NewLocationService(geocoder))

	return api
}

func decodeBody(t *testing.T, raw []byte) map[string]any {
	t.Helper()

	var body map[string]any
	require.NoError(t, json.Unmarshal(raw, &body))

	return body
}

func TestLocationsEndpoint(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		query      string
		wantStatus int
	}{
		{name: "a long enough query succeeds", query: "?q=bos", wantStatus: http.StatusOK},
		{name: "a short query is rejected", query: "?q=b", wantStatus: http.StatusUnprocessableEntity},
		{name: "a missing query is rejected", query: "", wantStatus: http.StatusUnprocessableEntity},
		// Long enough for the schema but empty once trimmed, so only the service
		// catches it — which is why that check is not redundant with the tag.
		{name: "a whitespace-only query is rejected", query: "?q=%20%20%20", wantStatus: http.StatusBadRequest},
		{name: "a limit above the maximum is rejected", query: "?q=bos&limit=11", wantStatus: http.StatusUnprocessableEntity},
		{name: "a zero limit is rejected", query: "?q=bos&limit=0", wantStatus: http.StatusUnprocessableEntity},
		{name: "a limit within range succeeds", query: "?q=bos&limit=10", wantStatus: http.StatusOK},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			resp := newTestAPI(t, NewFakeGeocoder(boston)).Get("/api/v1/locations" + tt.query)

			require.Equal(t, tt.wantStatus, resp.Code, "body: %s", resp.Body)
		})
	}
}

func TestLocationsEndpointShapesItsBody(t *testing.T) {
	t.Parallel()

	resp := newTestAPI(t, NewFakeGeocoder(boston, budapest)).Get("/api/v1/locations?q=city&limit=5")

	require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)

	body := decodeBody(t, resp.Body.Bytes())
	assert.InDelta(t, float64(5), body["limit"], 0)
	// Deliberately no total or offset: the provider has neither.
	assert.NotContains(t, body, "total")
	assert.NotContains(t, body, "offset")

	data, ok := body["data"].([]any)
	require.True(t, ok, "data should be a list")
	require.Len(t, data, 2)

	first, ok := data[0].(map[string]any)
	require.True(t, ok)
	assert.Equal(t, "Boston", first["locality"])
	assert.Equal(t, "MA", first["state_code"])
	assert.InDelta(t, 42.3601, first["latitude"], 0.00001)
}
