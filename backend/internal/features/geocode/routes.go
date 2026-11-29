package geocode

import (
	"log/slog"
	"net/http"

	"boutline/internal/config"
	"boutline/internal/types"

	"github.com/danielgtaylor/huma/v2"
)

// /locations rather than /places: this is a stream of provider suggestions, not
// a collection we store and can address by id.
const locationBasePath = "/api/v1/locations"

func RegisterLocationRoutes(api huma.API, params *types.ServiceParams) {
	RegisterLocationService(api, NewLocationService(newGeocoder(params.Config.Geocoding)))
}

func RegisterLocationService(api huma.API, service LocationService) {
	huma.Register(api, huma.Operation{
		OperationID: "listLocations",
		Method:      http.MethodGet,
		Path:        locationBasePath,
		Summary:     "Search places to tag a tournament with",
		Description: "Proxies a geocoding provider so the API key stays server-side. " +
			"Results are not stored: a tournament keeps the coordinates and names it was given.",
		Tags: []string{"Locations"},
	}, service.ListLocations)
}

// Which implementation is in use is logged once at startup, so nobody spends an
// afternoon wondering why every search returns the same handful of cities.
// config.LoadGeocodingConfig has already refused to start outside dev or test
// without a key, so falling back to the fixture here is safe.
func newGeocoder(cfg config.GeocodingConfig) Geocoder {
	if cfg.UsesFixture() {
		slog.Warn("location search is answering from the embedded fixture; set GEOAPIFY_API_KEY for real results")

		return MustNewFixtureGeocoder()
	}

	slog.Info("location search is using Geoapify", "base_url", cfg.BaseURL, "timeout", cfg.Timeout)

	return NewGeoapifyGeocoder(&http.Client{Timeout: cfg.Timeout}, cfg.BaseURL, cfg.APIKey)
}
