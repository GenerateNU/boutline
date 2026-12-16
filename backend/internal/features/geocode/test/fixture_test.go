package test

import (
	"strings"
	"testing"

	"boutline/internal/features/geocode"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// The fixture is compiled in and serves real dev traffic without a key, so a
// malformed file has to fail here rather than at someone's first search.
func TestFixtureGeocoderParsesTheEmbeddedFile(t *testing.T) {
	t.Parallel()

	geocoder, err := geocode.NewFixtureGeocoder()
	require.NoError(t, err)

	all, err := geocoder.Suggest(t.Context(), geocode.Query{Text: "", Limit: 100})
	require.NoError(t, err)
	assert.NotEmpty(t, all)

	for _, suggestion := range all {
		assert.NotEmpty(t, suggestion.Label, "every fixture row needs a label to display")
		assert.NotEmpty(t, suggestion.CountryCode, "every fixture row needs a country code")
		assert.NotZero(t, suggestion.Latitude, "a row with no coordinates could not tag a tournament")
		assert.NotZero(t, suggestion.Longitude)
	}
}

func TestFixtureGeocoderFiltersAndLimits(t *testing.T) {
	t.Parallel()

	geocoder, err := geocode.NewFixtureGeocoder()
	require.NoError(t, err)

	tests := []struct {
		name      string
		text      string
		limit     int
		wantFirst string
		wantCount int
	}{
		{name: "a city prefix", text: "bos", limit: 5, wantFirst: "Boston, MA, United States of America", wantCount: 2},
		{name: "a neighbourhood", text: "roxbury", limit: 5, wantFirst: "Roxbury Crossing, Boston, MA 02120, United States of America", wantCount: 1},
		{name: "case does not matter", text: "CAMBRIDGE", limit: 5, wantFirst: "Cambridge, MA, United States of America", wantCount: 1},
		{name: "nothing matches", text: "atlantis", limit: 5, wantCount: 0},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			got, err := geocoder.Suggest(t.Context(), geocode.Query{Text: tt.text, Limit: tt.limit})
			require.NoError(t, err)
			require.Len(t, got, tt.wantCount)

			if tt.wantCount > 0 {
				assert.Equal(t, tt.wantFirst, got[0].Label)
			}
		})
	}
}

func TestFixtureGeocoderHonoursTheLimit(t *testing.T) {
	t.Parallel()

	geocoder, err := geocode.NewFixtureGeocoder()
	require.NoError(t, err)

	got, err := geocoder.Suggest(t.Context(), geocode.Query{Text: "united states", Limit: 2})
	require.NoError(t, err)
	assert.Len(t, got, 2)
}

// The admin-labels-it-differently case the whole design exists for: the
// geocoder's locality is a neighbourhood, and an organiser may call it Boston.
func TestFixtureHasANeighbourhoodDistinctFromItsCity(t *testing.T) {
	t.Parallel()

	geocoder, err := geocode.NewFixtureGeocoder()
	require.NoError(t, err)

	got, err := geocoder.Suggest(t.Context(), geocode.Query{Text: "roxbury", Limit: 1})
	require.NoError(t, err)
	require.Len(t, got, 1)

	assert.Equal(t, "Roxbury Crossing", got[0].Locality)
	assert.True(t, strings.Contains(got[0].Label, "Boston"),
		"the label should still mention the city an organiser might use instead")
}
