package test

import (
	"errors"
	"net/http"
	"testing"

	"boutline/internal/errs"
	"boutline/internal/features/geocode"

	"github.com/danielgtaylor/huma/v2"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func apiError(t *testing.T, err error) (int, string) {
	t.Helper()

	var model *huma.ErrorModel
	require.ErrorAs(t, err, &model)

	return model.Status, model.Detail
}

var boston = geocode.Suggestion{
	Label:       "Boston, MA, United States of America",
	Locality:    "Boston",
	StateCode:   "MA",
	State:       "Massachusetts",
	CountryCode: "us",
	Latitude:    42.3601,
	Longitude:   -71.0589,
	ResultType:  "city",
}

var budapest = geocode.Suggestion{
	Label:       "Budapest, Hungary",
	Locality:    "Budapest",
	CountryCode: "hu",
	Latitude:    47.4979,
	Longitude:   19.0402,
	ResultType:  "city",
}

func TestListLocationsMapsASuggestion(t *testing.T) {
	t.Parallel()

	out, err := geocode.NewLocationService(NewFakeGeocoder(boston)).
		ListLocations(t.Context(), &geocode.LocationListInput{Query: "bos", Limit: 5})

	require.NoError(t, err)
	require.Len(t, out.Body.Data, 1)

	got := out.Body.Data[0]
	assert.Equal(t, "Boston, MA, United States of America", got.Label)
	assert.Equal(t, "Boston", got.Locality)
	assert.Equal(t, "MA", got.StateCode)
	assert.Equal(t, "us", got.CountryCode)
	assert.InDelta(t, 42.3601, got.Latitude, 0)
	assert.InDelta(t, -71.0589, got.Longitude, 0)
	// Synthesized from the coordinates, never a provider id.
	assert.Equal(t, "42.360100,-71.058900", got.ID)
}

func TestListLocationsLeavesANonUSResultWithoutAState(t *testing.T) {
	t.Parallel()

	out, err := geocode.NewLocationService(NewFakeGeocoder(budapest)).
		ListLocations(t.Context(), &geocode.LocationListInput{Query: "buda", Limit: 5})

	require.NoError(t, err)
	require.Len(t, out.Body.Data, 1)
	assert.Empty(t, out.Body.Data[0].StateCode)
	assert.Equal(t, "hu", out.Body.Data[0].CountryCode)
}

func TestListLocationsRejectsAShortQuery(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name  string
		query string
	}{
		{name: "empty", query: ""},
		{name: "one character", query: "b"},
		{name: "two characters", query: "bo"},
		{name: "whitespace padded to length", query: " b "},
		{name: "one multibyte character", query: "東"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			geocoder := NewFakeGeocoder(boston)
			_, err := geocode.NewLocationService(geocoder).
				ListLocations(t.Context(), &geocode.LocationListInput{Query: tt.query, Limit: 5})

			require.Error(t, err)
			status, detail := apiError(t, err)
			assert.Equal(t, http.StatusBadRequest, status)
			assert.Equal(t, "q must be at least 3 characters", detail)
			// The point of the minimum is that no billed request goes out.
			assert.Empty(t, geocoder.LastQuery.Text)
		})
	}
}

func TestListLocationsClampsTheLimit(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name      string
		limit     int
		wantLimit int
	}{
		{name: "zero becomes one", limit: 0, wantLimit: 1},
		{name: "negative becomes one", limit: -5, wantLimit: 1},
		{name: "within range is kept", limit: 3, wantLimit: 3},
		{name: "above the maximum is capped", limit: 99, wantLimit: geocode.LocationMaxLimit},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			geocoder := NewFakeGeocoder(boston)
			out, err := geocode.NewLocationService(geocoder).
				ListLocations(t.Context(), &geocode.LocationListInput{Query: "bos", Limit: tt.limit})

			require.NoError(t, err)
			assert.Equal(t, tt.wantLimit, out.Body.Limit)
			assert.Equal(t, tt.wantLimit, geocoder.LastQuery.Limit)
		})
	}
}

func TestListLocationsTrimsTheQueryBeforeSearching(t *testing.T) {
	t.Parallel()

	geocoder := NewFakeGeocoder(boston)
	_, err := geocode.NewLocationService(geocoder).
		ListLocations(t.Context(), &geocode.LocationListInput{Query: "  boston  ", Limit: 5})

	require.NoError(t, err)
	assert.Equal(t, "boston", geocoder.LastQuery.Text)
}

func TestListLocationsReportsAProviderFailure(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		err        error
		wantStatus int
		wantDetail string
	}{
		{
			name:       "a plain error is not leaked to the client",
			err:        errors.New("connection refused"),
			wantStatus: http.StatusInternalServerError,
			wantDetail: "internal server error",
		},
		{
			name:       "an API error from the provider carries its status and message through",
			err:        errs.NewAPIError(http.StatusBadGateway, errors.New("location search is unavailable")),
			wantStatus: http.StatusBadGateway,
			wantDetail: "location search is unavailable",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			geocoder := NewFakeGeocoder()
			geocoder.Err = tt.err

			_, err := geocode.NewLocationService(geocoder).
				ListLocations(t.Context(), &geocode.LocationListInput{Query: "bos", Limit: 5})

			require.Error(t, err)
			status, detail := apiError(t, err)
			assert.Equal(t, tt.wantStatus, status)
			assert.Equal(t, tt.wantDetail, detail)
		})
	}
}

func TestListLocationsReturnsAnEmptyListNotNull(t *testing.T) {
	t.Parallel()

	out, err := geocode.NewLocationService(NewFakeGeocoder()).
		ListLocations(t.Context(), &geocode.LocationListInput{Query: "nowhere", Limit: 5})

	require.NoError(t, err)
	assert.Empty(t, out.Body.Data)
	assert.NotNil(t, out.Body.Data)
}
