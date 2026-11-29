package tournament

import "math"

const (
	// One degree of latitude is a near-constant 69 miles. A degree of
	// longitude shrinks towards the poles by cos(latitude).
	milesPerDegreeLatitude = 69.0

	maxLatitude  = 90.0
	maxLongitude = 180.0
)

// BoundingBox returns the latitude and longitude range enclosing a circle of
// radiusMi around the point. It is deliberately generous: it is only the
// indexable prefilter for a proximity search, and the exact great-circle
// distance trims the corners afterwards.
//
// Near a pole, or for a radius wide enough to wrap the globe, the longitude
// range widens to the whole world rather than wrapping — a bigger box returns
// the same rows, just less cheaply.
func BoundingBox(latitude, longitude, radiusMi float64) (minLat, maxLat, minLon, maxLon float64) {
	latDelta := radiusMi / milesPerDegreeLatitude
	minLat = math.Max(latitude-latDelta, -maxLatitude)
	maxLat = math.Min(latitude+latDelta, maxLatitude)

	shrink := math.Cos(latitude * math.Pi / 180)
	lonDelta := maxLongitude
	if shrink > 0 {
		lonDelta = math.Min(latDelta/shrink, maxLongitude)
	}
	minLon = math.Max(longitude-lonDelta, -maxLongitude)
	maxLon = math.Min(longitude+lonDelta, maxLongitude)

	return minLat, maxLat, minLon, maxLon
}
