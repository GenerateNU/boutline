package geocode

import "context"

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

// Geocoder autocomplete
type Geocoder interface {
	Suggest(ctx context.Context, query Query) ([]Suggestion, error)
}
