package tournament

import "math"

const (
	milesPerDegreeLatitude = 69.0

	maxLatitude  = 90.0
	maxLongitude = 180.0
)

// Returns a bounding box for a given lat/lon. Approximate, used for indexing
// Doesn't wrap across antimeridian, ok for US-only tournaments
func BoundingBox(latitude, longitude, radiusMi float64) (minLat, maxLat, minLon, maxLon float64) {
	latDelta := radiusMi / milesPerDegreeLatitude
	minLat = math.Max(latitude-latDelta, -maxLatitude)
	maxLat = math.Min(latitude+latDelta, maxLatitude)

	outerLat := math.Max(math.Abs(minLat), math.Abs(maxLat))
	shrink := math.Cos(outerLat * math.Pi / 180)
	lonDelta := maxLongitude
	if shrink > 0 {
		lonDelta = math.Min(latDelta/shrink, maxLongitude)
	}
	minLon = math.Max(longitude-lonDelta, -maxLongitude)
	maxLon = math.Min(longitude+lonDelta, maxLongitude)

	return minLat, maxLat, minLon, maxLon
}
