package geocode

import (
	"context"
	"fmt"
	"strings"

	"boutline/internal/errs"
	"boutline/internal/utils"
)

const (
	// One provider request is one billed credit regardless of how many results
	// it returns, so the minimum query length is the cost control and the limit
	// is purely about how long the dropdown is.
	LocationMinQueryLength = 3
	LocationDefaultLimit   = 5
	LocationMaxLimit       = 10
)

type LocationService interface {
	ListLocations(ctx context.Context, input *LocationListInput) (*LocationListOutput, error)
}

type locationService struct {
	geocoder Geocoder
}

func NewLocationService(geocoder Geocoder) LocationService {
	return &locationService{geocoder: geocoder}
}

func (s *locationService) ListLocations(
	ctx context.Context,
	input *LocationListInput,
) (*LocationListOutput, error) {
	term := strings.TrimSpace(input.Query)
	if len(term) < LocationMinQueryLength {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("q must be at least %d characters", LocationMinQueryLength), errs.ErrInvalidInput))
	}

	limit := utils.Clamp(input.Limit, 1, LocationMaxLimit)

	suggestions, err := s.geocoder.Suggest(ctx, Query{Text: term, Limit: limit})
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("suggest locations: %w", err))
	}

	data := make([]LocationResponse, 0, len(suggestions))
	for _, suggestion := range suggestions {
		data = append(data, LocationResponse{
			// Synthesized from the coordinates rather than taken from the provider:
			// the frontend needs a key, and storing a provider id is exactly the
			// lock-in and licensing trap this design avoids.
			ID:          fmt.Sprintf("%.6f,%.6f", suggestion.Latitude, suggestion.Longitude),
			Label:       suggestion.Label,
			Locality:    suggestion.Locality,
			StateCode:   strings.ToUpper(suggestion.StateCode),
			State:       suggestion.State,
			CountryCode: suggestion.CountryCode,
			Latitude:    suggestion.Latitude,
			Longitude:   suggestion.Longitude,
			ResultType:  suggestion.ResultType,
		})
	}

	return &LocationListOutput{Body: LocationListBody{Data: data, Limit: limit}}, nil
}
