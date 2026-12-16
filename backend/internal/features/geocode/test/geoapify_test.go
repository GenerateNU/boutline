package test

import (
	"bytes"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/geocode"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// A real Geoapify autocomplete body, trimmed to one feature. geometry holds
// [lon, lat] while properties hold lat/lon the right way round, which is the
// point of this fixture: the parser must read properties.
const geoapifyBody = `{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": {
        "formatted": "Boston, MA, United States of America",
        "city": "Boston",
        "state": "Massachusetts",
        "state_code": "MA",
        "country_code": "us",
        "lat": 42.3601,
        "lon": -71.0589,
        "result_type": "city",
        "rank": { "confidence": 1 }
      },
      "geometry": { "type": "Point", "coordinates": [-71.0589, 42.3601] }
    }
  ]
}`

func newGeocoderAgainst(t *testing.T, handler http.HandlerFunc) (geocode.Geocoder, *httptest.Server) {
	t.Helper()

	server := httptest.NewServer(handler)
	t.Cleanup(server.Close)

	return geocode.NewGeoapifyGeocoder(&http.Client{Timeout: time.Second}, server.URL, "test-key"), server
}

func TestGeoapifyReadsCoordinatesFromProperties(t *testing.T) {
	t.Parallel()

	var gotQuery string
	geocoder, _ := newGeocoderAgainst(t, func(w http.ResponseWriter, r *http.Request) {
		gotQuery = r.URL.RawQuery
		_, _ = w.Write([]byte(geoapifyBody))
	})

	got, err := geocoder.Suggest(t.Context(), geocode.Query{Text: "boston", Limit: 5})
	require.NoError(t, err)
	require.Len(t, got, 1)

	// Latitude, not longitude: reading geometry.coordinates[0] would give -71.
	assert.InDelta(t, 42.3601, got[0].Latitude, 0)
	assert.InDelta(t, -71.0589, got[0].Longitude, 0)
	assert.Equal(t, "Boston", got[0].Locality)
	assert.Equal(t, "MA", got[0].StateCode)

	assert.Contains(t, gotQuery, "text=boston")
	assert.Contains(t, gotQuery, "limit=5")
}

func TestGeoapifyMapsAnUpstreamFailureToABadGateway(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name   string
		status int
		body   string
	}{
		{name: "unauthorized", status: http.StatusUnauthorized, body: `{"message":"bad key"}`},
		{name: "rate limited", status: http.StatusTooManyRequests, body: `{"message":"slow down"}`},
		{name: "upstream error", status: http.StatusInternalServerError, body: ""},
		{name: "unreadable body", status: http.StatusOK, body: "not json"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			geocoder, _ := newGeocoderAgainst(t, func(w http.ResponseWriter, _ *http.Request) {
				w.WriteHeader(tt.status)
				_, _ = w.Write([]byte(tt.body))
			})

			_, err := geocoder.Suggest(t.Context(), geocode.Query{Text: "boston", Limit: 5})

			// The geocoder returns errs.APIError; the service is what wraps it into
			// huma's model, so this layer is asserted on its own terms.
			require.Error(t, err)
			var apiErr errs.APIError
			require.ErrorAs(t, err, &apiErr)
			assert.Equal(t, http.StatusBadGateway, apiErr.StatusCode)
		})
	}
}

// TestGeoapifyNeverLogsTheAPIKeyOnTransportFailure guards against a regression
// where a *url.Error's Error() string (which embeds the request URL, and thus
// apiKey) was logged whole. No t.Parallel: it swaps the process-global slog
// default logger.
func TestGeoapifyNeverLogsTheAPIKeyOnTransportFailure(t *testing.T) {
	const fakeKey = "super-secret-test-key"

	var buf bytes.Buffer
	previous := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&buf, nil)))
	t.Cleanup(func() { slog.SetDefault(previous) })

	geocoder := geocode.NewGeoapifyGeocoder(&http.Client{Timeout: time.Second}, "http://127.0.0.1:0", fakeKey)

	_, err := geocoder.Suggest(t.Context(), geocode.Query{Text: "boston", Limit: 5})

	require.Error(t, err)
	var apiErr errs.APIError
	require.ErrorAs(t, err, &apiErr)
	assert.Equal(t, http.StatusBadGateway, apiErr.StatusCode)

	assert.NotContains(t, buf.String(), fakeKey)
}

func TestGeoapifyDecodesAnEmptyFeatureCollection(t *testing.T) {
	t.Parallel()

	geocoder, _ := newGeocoderAgainst(t, func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte(`{"type":"FeatureCollection","features":[]}`))
	})

	got, err := geocoder.Suggest(t.Context(), geocode.Query{Text: "atlantis", Limit: 5})

	require.NoError(t, err)
	assert.Empty(t, got)
}

// A rural address has no city and anywhere outside the US has no state_code, so
// missing fields decode to empty strings rather than failing the whole request.
func TestGeoapifyToleratesMissingAddressComponents(t *testing.T) {
	t.Parallel()

	geocoder, _ := newGeocoderAgainst(t, func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte(`{"features":[{"properties":{
			"formatted":"Somewhere, Hungary","country_code":"hu","lat":47.5,"lon":19.0}}]}`))
	})

	got, err := geocoder.Suggest(t.Context(), geocode.Query{Text: "somewhere", Limit: 5})

	require.NoError(t, err)
	require.Len(t, got, 1)
	assert.Equal(t, "Somewhere, Hungary", got[0].Label)
	assert.Empty(t, got[0].Locality)
	assert.Empty(t, got[0].StateCode)
}
