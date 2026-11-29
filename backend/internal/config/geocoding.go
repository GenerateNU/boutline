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

// Points to Geoapify. APIKey can be omitted to use the mock fixture (for test and dev).
type GeocodingConfig struct {
	APIKey  string
	BaseURL string        `validate:"required,url"`
	Timeout time.Duration `validate:"required"`
	Limit   int           `validate:"required,gt=0,lte=20"`
}

func (c GeocodingConfig) UsesFixture() bool {
	return c.APIKey == ""
}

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
