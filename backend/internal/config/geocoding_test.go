package config

import (
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestLoadGeocodingConfigDefaults(t *testing.T) {
	t.Setenv("APP_ENVIRONMENT", DefaultEnvironment)
	t.Setenv("GEOAPIFY_API_KEY", "")

	cfg, err := LoadGeocodingConfig()

	require.NoError(t, err)
	assert.Equal(t, DefaultGeocodingBaseURL, cfg.BaseURL)
	assert.Equal(t, DefaultGeocodingTimeout, cfg.Timeout)
	assert.Equal(t, DefaultGeocodingLimit, cfg.Limit)
	assert.True(t, cfg.UsesFixture(), "no key in dev means the fixture answers")
}

// A deploy that forgets the key must fail to start rather than quietly serving
// a handful of fixture cities as if they were real places.
func TestLoadGeocodingConfigRequiresAKeyOutsideDevAndTest(t *testing.T) {
	tests := []struct {
		name        string
		environment string
		apiKey      string
		wantErr     bool
	}{
		{name: "dev without a key falls back to the fixture", environment: "dev"},
		{name: "test without a key falls back to the fixture", environment: "test"},
		{name: "production without a key is refused", environment: "production", wantErr: true},
		{name: "staging without a key is refused", environment: "staging", wantErr: true},
		{name: "an unset environment without a key is refused", environment: "", wantErr: true},
		{name: "production with a key is fine", environment: "production", apiKey: "a-real-key"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Setenv("APP_ENVIRONMENT", tt.environment)
			t.Setenv("GEOAPIFY_API_KEY", tt.apiKey)

			cfg, err := LoadGeocodingConfig()

			if tt.wantErr {
				require.Error(t, err)
				assert.Contains(t, err.Error(), "GEOAPIFY_API_KEY is required")

				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.apiKey == "", cfg.UsesFixture())
		})
	}
}

func TestLoadGeocodingConfigReadsOverrides(t *testing.T) {
	t.Setenv("APP_ENVIRONMENT", DefaultEnvironment)
	t.Setenv("GEOAPIFY_API_KEY", "")
	t.Setenv("GEOAPIFY_BASE_URL", "https://example.test/autocomplete")
	t.Setenv("GEOCODING_TIMEOUT", "7s")
	t.Setenv("GEOCODING_LIMIT", "9")

	cfg, err := LoadGeocodingConfig()

	require.NoError(t, err)
	assert.Equal(t, "https://example.test/autocomplete", cfg.BaseURL)
	assert.Equal(t, 7*time.Second, cfg.Timeout)
	assert.Equal(t, 9, cfg.Limit)
}

func TestLoadGeocodingConfigRejectsInvalidValues(t *testing.T) {
	tests := []struct {
		name  string
		key   string
		value string
	}{
		{name: "a limit above the maximum", key: "GEOCODING_LIMIT", value: "21"},
		{name: "a zero limit", key: "GEOCODING_LIMIT", value: "0"},
		{name: "an unparseable limit", key: "GEOCODING_LIMIT", value: "many"},
		{name: "an unparseable timeout", key: "GEOCODING_TIMEOUT", value: "soon"},
		{name: "a base URL that is not a URL", key: "GEOAPIFY_BASE_URL", value: "not-a-url"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Setenv("APP_ENVIRONMENT", DefaultEnvironment)
			t.Setenv("GEOAPIFY_API_KEY", "")
			t.Setenv(tt.key, tt.value)

			_, err := LoadGeocodingConfig()

			require.Error(t, err)
		})
	}
}
