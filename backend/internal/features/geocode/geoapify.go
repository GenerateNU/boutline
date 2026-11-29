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

// geoapifyResponse is Geoapify's autocomplete envelope: a GeoJSON
// FeatureCollection. Latitude and longitude are read from properties rather
// than geometry.coordinates, which is [longitude, latitude] — reversed from how
// everyone says it, and the usual way this integration breaks.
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

type geoapifyGeocoder struct {
	client  *http.Client
	baseURL string
	apiKey  string
}

func NewGeoapifyGeocoder(client *http.Client, baseURL, apiKey string) Geocoder {
	return &geoapifyGeocoder{client: client, baseURL: baseURL, apiKey: apiKey}
}

// No retry on purpose: an autocomplete keystroke is already superseded by the
// next one, and one request is one billed credit, so a retry doubles the cost
// of a response nobody is waiting for any more.
func (g *geoapifyGeocoder) Suggest(ctx context.Context, query Query) ([]Suggestion, error) {
	params := url.Values{
		"text":   {query.Text},
		"limit":  {strconv.Itoa(query.Limit)},
		"format": {"geojson"},
		"apiKey": {g.apiKey},
	}

	request, err := http.NewRequestWithContext(ctx, http.MethodGet, g.baseURL+"?"+params.Encode(), nil)
	if err != nil {
		return nil, fmt.Errorf("build geoapify request: %w", err)
	}

	response, err := g.client.Do(request)
	if err != nil {
		// The URL carries the API key, so only the error's shape is logged.
		slog.Error("geoapify request failed", "err", err.Error())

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

	// Decoded leniently: a rural address has no city and anywhere outside the US
	// has no state_code, so a missing field is empty rather than an error.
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

	slog.Debug("geoapify suggestions", "query_length", len(query.Text), "results", len(suggestions))

	return suggestions, nil
}
