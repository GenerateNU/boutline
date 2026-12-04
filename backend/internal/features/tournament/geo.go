package tournament

import "math"

const (
	milesPerDegreeLatitude = 69.0

	maxLatitude  = 90.0
	maxLongitude = 180.0
)

// Returns a bounding box for a given lat/lon. Approximate, used for indexing;
// the great-circle distance check is the real filter applied after this.
//
// This does not wrap across the antimeridian: minLon/maxLon are clamped to
// ±180 rather than continued on the other side, so a box centered near ±180
// misses nearby points on the far side (e.g. (0, 179.9) with a 50mi radius
// does not reach (0, -179.95), about 10mi away). Acceptable since boutline's
// tournaments are US-only.
func BoundingBox(latitude, longitude, radiusMi float64) (minLat, maxLat, minLon, maxLon float64) {
	latDelta := radiusMi / milesPerDegreeLatitude
	minLat = math.Max(latitude-latDelta, -maxLatitude)
	maxLat = math.Min(latitude+latDelta, maxLatitude)

	// A degree of longitude covers less ground the closer it is to a pole, so
	// the box must shrink by the cosine of its outermost latitude (whichever
	// clamped edge is farther from the equator) rather than the center's —
	// otherwise the box is too narrow near the poles and excludes points that
	// are genuinely inside the radius.
	outerLat := maxLat
	if math.Abs(minLat) > math.Abs(maxLat) {
		outerLat = minLat
	}
	shrink := math.Cos(outerLat * math.Pi / 180)
	lonDelta := maxLongitude
	if shrink > 0 {
		lonDelta = math.Min(latDelta/shrink, maxLongitude)
	}
	minLon = math.Max(longitude-lonDelta, -maxLongitude)
	maxLon = math.Min(longitude+lonDelta, maxLongitude)

	return minLat, maxLat, minLon, maxLon
}
