package geocode

import (
	"context"
	"embed"
	"encoding/json"
	"fmt"
	"strings"
)

// Sample Geoapify responses for when the real API is not accessible
// TODO: replace fixtures/autocomplete.json with a true Geoapify capture
//
//go:embed fixtures/autocomplete.json
var fixtureFS embed.FS

type fixtureGeocoder struct {
	suggestions []Suggestion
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

// Only filters results, doesn't mimic ranking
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
