package tournament

import "math"

const (
	milesPerDegreeLatitude = 69.0

	maxLatitude  = 90.0
	maxLongitude = 180.0
)

// Returns a bounding box for a given lat/lon. Approximate, used for indexing.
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
