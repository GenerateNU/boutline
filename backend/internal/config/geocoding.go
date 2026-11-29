package config

import (
	"errors"
	"fmt"
	"os"
	"time"

	"github.com/go-playground/validator/v10"
)

const (
	DefaultGeocodingBaseURL = "https://api.geoapify.com/v1/geocode/autocomplete"
	DefaultGeocodingTimeout = 3 * time.Second
	DefaultGeocodingLimit   = 5
)

// GeocodingConfig points the location search at Geoapify. An empty APIKey makes
// the feature serve its embedded fixture instead, which is why the key is not
// required here and is guarded by environment below.
type GeocodingConfig struct {
	APIKey  string
	BaseURL string        `validate:"required,url"`
	Timeout time.Duration `validate:"required"`
	Limit   int           `validate:"required,gt=0,lte=20"`
}

// UsesFixture reports whether location search will answer from the embedded
// fixture rather than the provider.
func (c GeocodingConfig) UsesFixture() bool {
	return c.APIKey == ""
}

// LoadGeocodingConfig reads APP_ENVIRONMENT raw rather than through its "dev"
// default, so a deploy that forgets GEOAPIFY_API_KEY fails to start instead of
// quietly serving a handful of fixture cities as if they were real places.
func LoadGeocodingConfig() (*GeocodingConfig, error) {
	timeout, err := durationEnv("GEOCODING_TIMEOUT", DefaultGeocodingTimeout)
	if err != nil {
		return nil, err
	}

	limit, err := intEnv("GEOCODING_LIMIT", DefaultGeocodingLimit)
	if err != nil {
		return nil, err
	}

	cfg := &GeocodingConfig{
		APIKey:  stringEnv("GEOAPIFY_API_KEY", ""),
		BaseURL: stringEnv("GEOAPIFY_BASE_URL", DefaultGeocodingBaseURL),
		Timeout: timeout,
		Limit:   limit,
	}

	environment := os.Getenv("APP_ENVIRONMENT")
	if cfg.APIKey == "" && environment != DefaultEnvironment && environment != "test" {
		return nil, errors.New("GEOAPIFY_API_KEY is required unless APP_ENVIRONMENT is dev or test")
	}

	if err := validator.New().Struct(cfg); err != nil {
		return nil, fmt.Errorf("invalid GeocodingConfig: %w", err)
	}

	return cfg, nil
}
