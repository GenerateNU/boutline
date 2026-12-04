package geocode

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"net/url"
	"strconv"

	"boutline/internal/errs"
)

// Geoapify, GeoJSON FeatureCollection
type geoapifyResponse struct {
	Features []struct {
		Properties struct {
			Formatted   string  `json:"formatted"`
			City        string  `json:"city"`
			StateCode   string  `json:"state_code"`
			State       string  `json:"state"`
			CountryCode string  `json:"country_code"`
			Latitude    float64 `json:"lat"`
			Longitude   float64 `json:"lon"`
			ResultType  string  `json:"result_type"`
		} `json:"properties"`
	} `json:"features"`
}

// The product is US-only for now, so autocomplete results are restricted to
// the US regardless of what the provider's index would otherwise return.
const geoapifyCountryFilter = "countrycode:us"

type geoapifyGeocoder struct {
	client  *http.Client
	baseURL string
	apiKey  string
}

func NewGeoapifyGeocoder(client *http.Client, baseURL, apiKey string) Geocoder {
	return &geoapifyGeocoder{client: client, baseURL: baseURL, apiKey: apiKey}
}

func (g *geoapifyGeocoder) Suggest(ctx context.Context, query Query) ([]Suggestion, error) {
	params := url.Values{
		"text":   {query.Text},
		"limit":  {strconv.Itoa(query.Limit)},
		"format": {"geojson"},
		"apiKey": {g.apiKey},
		"filter": {geoapifyCountryFilter},
	}

	request, err := http.NewRequestWithContext(ctx, http.MethodGet, g.baseURL+"?"+params.Encode(), nil)
	if err != nil {
		return nil, fmt.Errorf("build geoapify request: %w", err)
	}

	response, err := g.client.Do(request)
	if err != nil {
		// client.Do wraps transport failures in *url.Error, whose Error() embeds
		// the full request URL (and thus apiKey). Log only the underlying cause.
		logErr := error(err)
		var urlErr *url.Error
		if errors.As(err, &urlErr) {
			logErr = urlErr.Err
		}
		slog.Error("geoapify request failed", "err", logErr)

		if errors.Is(err, context.DeadlineExceeded) {
			return nil, errs.NewAPIError(http.StatusGatewayTimeout, errors.New("location search timed out"))
		}

		return nil, errs.NewAPIError(http.StatusBadGateway, errors.New("location search is unavailable"))
	}
	defer func() {
		if closeErr := response.Body.Close(); closeErr != nil {
			slog.Error("close geoapify response body", "err", closeErr.Error())
		}
	}()

	if response.StatusCode != http.StatusOK {
		slog.Error("geoapify returned an error", "status", response.StatusCode, "query_length", len(query.Text))

		return nil, errs.NewAPIError(http.StatusBadGateway, errors.New("location search is unavailable"))
	}

	var decoded geoapifyResponse
	if err := json.NewDecoder(response.Body).Decode(&decoded); err != nil {
		slog.Error("decode geoapify response", "err", err.Error())

		return nil, errs.NewAPIError(http.StatusBadGateway, errors.New("location search returned something unreadable"))
	}

	suggestions := mapGeoapifySuggestions(decoded)

	slog.Debug("geoapify suggestions", "query_length", len(query.Text), "results", len(suggestions))

	return suggestions, nil
}

// Note: decode allows missing fields
func mapGeoapifySuggestions(decoded geoapifyResponse) []Suggestion {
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

	return suggestions
}
