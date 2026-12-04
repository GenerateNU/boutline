package geocode

import (
	"context"
	"fmt"
	"strings"
	"unicode/utf8"

	"boutline/internal/errs"
	"boutline/internal/utils"
)

const (
	// Keep this reasonably long to reduce billed API requests
	LocationMinQueryLength = 3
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

// TODO: We may need to rate limit this per client, or else someone could use it maliciously to get
// Geoapify responses while billing us. May also be worth caching with Redis (with a short expiration)
// in case someone repeats a search a few times so we don't get billed extra.
func (s *locationService) ListLocations(
	ctx context.Context,
	input *LocationListInput,
) (*LocationListOutput, error) {
	term := strings.TrimSpace(input.Query)
	if utf8.RuneCountInString(term) < LocationMinQueryLength {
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
