package test

import (
	"testing"

	"boutline/internal/features/tournament"

	"github.com/stretchr/testify/assert"
)

// The box is the prefilter for a proximity search, so what matters is that it
// never excludes a place inside the radius. These assert containment rather
// than exact degrees.
func TestBoundingBoxContainsEveryPlaceInsideTheRadius(t *testing.T) {
	t.Parallel()

	boston := struct{ lat, lon float64 }{42.3601, -71.0589}

	tests := []struct {
		name       string
		centerLat  float64
		centerLon  float64
		latitude   float64
		longitude  float64
		radiusMi   float64
		wantInside bool
	}{
		{name: "Cambridge is 3 miles out, inside a 25 mile box", centerLat: boston.lat, centerLon: boston.lon, latitude: 42.3736, longitude: -71.1097, radiusMi: 25, wantInside: true},
		{name: "Worcester is 40 miles out, inside a 50 mile box", centerLat: boston.lat, centerLon: boston.lon, latitude: 42.2626, longitude: -71.8023, radiusMi: 50, wantInside: true},
		{name: "Providence is 41 miles out, inside a 50 mile box", centerLat: boston.lat, centerLon: boston.lon, latitude: 41.8240, longitude: -71.4128, radiusMi: 50, wantInside: true},
		{name: "New York is 190 miles out, outside a 100 mile box", centerLat: boston.lat, centerLon: boston.lon, latitude: 40.7128, longitude: -73.9060, radiusMi: 100, wantInside: false},
		{name: "New York is inside a 300 mile box", centerLat: boston.lat, centerLon: boston.lon, latitude: 40.7128, longitude: -73.9060, radiusMi: 300, wantInside: true},
		{name: "Los Angeles is outside a 300 mile box", centerLat: boston.lat, centerLon: boston.lon, latitude: 34.0522, longitude: -118.2437, radiusMi: 300, wantInside: false},
		// The circle reaches latitudes closer to the pole than its center, where a
		// degree of longitude covers less ground; the box must widen for that or it
		// clips points the great-circle distance still counts as inside the radius.
		{name: "a point nearer the pole than the center, inside a 1000 mile box", centerLat: 60, centerLon: 0, latitude: 63.3, longitude: 29.5, radiusMi: 1000, wantInside: true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			minLat, maxLat, minLon, maxLon := tournament.BoundingBox(tt.centerLat, tt.centerLon, tt.radiusMi)
			inside := tt.latitude >= minLat && tt.latitude <= maxLat &&
				tt.longitude >= minLon && tt.longitude <= maxLon

			assert.Equal(t, tt.wantInside, inside)
		})
	}
}

func TestBoundingBoxStaysWithinValidCoordinates(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name      string
		latitude  float64
		longitude float64
		radiusMi  float64
	}{
		{name: "a radius wide enough to wrap the globe", latitude: 42.36, longitude: -71.06, radiusMi: 30000},
		{name: "at the north pole, where a degree of longitude collapses", latitude: 90, longitude: 0, radiusMi: 100},
		{name: "at the south pole", latitude: -90, longitude: 0, radiusMi: 100},
		{name: "at the antimeridian", latitude: 0, longitude: 180, radiusMi: 500},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			minLat, maxLat, minLon, maxLon := tournament.BoundingBox(tt.latitude, tt.longitude, tt.radiusMi)

			assert.GreaterOrEqual(t, minLat, -90.0)
			assert.LessOrEqual(t, maxLat, 90.0)
			assert.GreaterOrEqual(t, minLon, -180.0)
			assert.LessOrEqual(t, maxLon, 180.0)
			assert.LessOrEqual(t, minLat, maxLat)
			assert.LessOrEqual(t, minLon, maxLon)
		})
	}
}
