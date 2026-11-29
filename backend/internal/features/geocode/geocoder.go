package geocode

import "context"

// Suggestion is one place the provider offered for a query. Nothing is stored:
// a tournament keeps the coordinates and the names, never a provider id, so the
// provider stays swappable and no vendor's terms govern our rows.
type Suggestion struct {
	Label       string
	Locality    string
	StateCode   string
	State       string
	CountryCode string
	Latitude    float64
	Longitude   float64
	ResultType  string
}

type Query struct {
	Text  string
	Limit int
}

// Geocoder is the seam the provider sits behind. The real implementation calls
// Geoapify; the fixture one answers from an embedded file so tests and a
// keyless checkout never reach the network.
type Geocoder interface {
	Suggest(ctx context.Context, query Query) ([]Suggestion, error)
}
