package geocode

import (
	"context"
	"embed"
	"encoding/json"
	"fmt"
	"strings"
)

// Lives in fixtures/ rather than testdata/ because this is a runtime
// implementation, not test data: it answers real dev traffic whenever no API key
// is configured. Replace it with a byte-identical capture of a real Geoapify
// response once a key exists — the documented shape is not the live one.
//
//go:embed fixtures/autocomplete.json
var fixtureFS embed.FS

type fixtureGeocoder struct {
	suggestions []Suggestion
}

// MustNewFixtureGeocoder panics if the embedded fixture will not parse. The file
// is compiled in, so that is a programming error a test catches, not something
// a running server should degrade around.
func MustNewFixtureGeocoder() Geocoder {
	geocoder, err := NewFixtureGeocoder()
	if err != nil {
		panic(err)
	}

	return geocoder
}

func NewFixtureGeocoder() (Geocoder, error) {
	raw, err := fixtureFS.ReadFile("fixtures/autocomplete.json")
	if err != nil {
		return nil, fmt.Errorf("read geocoding fixture: %w", err)
	}

	var decoded geoapifyResponse
	if err := json.Unmarshal(raw, &decoded); err != nil {
		return nil, fmt.Errorf("decode geocoding fixture: %w", err)
	}

	suggestions := make([]Suggestion, 0, len(decoded.Features))
	for _, feature := range decoded.Features {
		properties := feature.Properties
		suggestions = append(suggestions, Suggestion{
			Label:       properties.Formatted,
			Locality:    properties.City,
			StateCode:   properties.StateCode,
			State:       properties.State,
			CountryCode: properties.CountryCode,
			Latitude:    properties.Latitude,
			Longitude:   properties.Longitude,
			ResultType:  properties.ResultType,
		})
	}

	return &fixtureGeocoder{suggestions: suggestions}, nil
}

// Filters rather than returning everything, so the picker behaves like the real
// one: typing narrows the list, and a test can assert a specific result.
func (f *fixtureGeocoder) Suggest(_ context.Context, query Query) ([]Suggestion, error) {
	term := strings.ToLower(query.Text)

	matched := make([]Suggestion, 0, query.Limit)
	for _, suggestion := range f.suggestions {
		if len(matched) == query.Limit {
			break
		}
		if strings.Contains(strings.ToLower(suggestion.Label), term) {
			matched = append(matched, suggestion)
		}
	}

	return matched, nil
}
