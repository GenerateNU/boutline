package config

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestLoadAppConfig(t *testing.T) {
	tests := []struct {
		name    string
		env     map[string]string
		want    AppConfig
		wantErr bool
	}{
		{
			name: "falls back to defaults in explicit dev",
			env:  map[string]string{"APP_ENVIRONMENT": "dev"},
			want: AppConfig{
				Name:                   DefaultAppName,
				Version:                DefaultAppVersion,
				Port:                   DefaultAppPort,
				AllowedOrigins:         DevAllowedOrigins,
				AuthRateLimitPerMinute: DefaultAuthRateLimitPerMinute,
			},
		},
		{
			name:    "requires origins when nothing is set",
			env:     map[string]string{},
			wantErr: true,
		},
		{
			name:    "requires origins outside dev",
			env:     map[string]string{"APP_ENVIRONMENT": "prod"},
			wantErr: true,
		},
		{
			name:    "rejects wildcard origins outside dev",
			env:     map[string]string{"APP_ENVIRONMENT": "prod", "APP_ALLOWED_ORIGINS": "*"},
			wantErr: true,
		},
		{
			name:    "rejects a wildcard inside an origin list outside dev",
			env:     map[string]string{"APP_ENVIRONMENT": "prod", "APP_ALLOWED_ORIGINS": "https://a, *"},
			wantErr: true,
		},
		{
			name: "keeps explicit origins outside dev",
			env:  map[string]string{"APP_ENVIRONMENT": "prod", "APP_ALLOWED_ORIGINS": "https://a,https://b"},
			want: AppConfig{
				Name:                   DefaultAppName,
				Version:                DefaultAppVersion,
				Port:                   DefaultAppPort,
				AllowedOrigins:         "https://a,https://b",
				AuthRateLimitPerMinute: DefaultAuthRateLimitPerMinute,
			},
		},
		{
			name:    "rejects a zero auth rate limit",
			env:     map[string]string{"APP_ENVIRONMENT": "dev", "APP_AUTH_RATE_LIMIT_PER_MINUTE": "0"},
			wantErr: true,
		},
		{
			name:    "rejects a non-numeric auth rate limit",
			env:     map[string]string{"APP_ENVIRONMENT": "dev", "APP_AUTH_RATE_LIMIT_PER_MINUTE": "many"},
			wantErr: true,
		},
		{
			name: "environment overrides every default",
			env: map[string]string{
				"APP_NAME":            "boutline-api",
				"APP_VERSION":         "1.2.3",
				"APP_PORT":            "9090",
				"APP_ALLOWED_ORIGINS": "https://boutline.app",
				"DEMO_TOOLS_ENABLED":  "true",

				"APP_ENVIRONMENT":                "prod",
				"APP_AUTH_RATE_LIMIT_PER_MINUTE": "25",
			},
			want: AppConfig{
				Name:                   "boutline-api",
				Version:                "1.2.3",
				Port:                   9090,
				AllowedOrigins:         "https://boutline.app",
				AuthRateLimitPerMinute: 25,
				DemoToolsEnabled:       true,
			},
		},
		{
			name:    "rejects a demo tools flag that isn't a boolean",
			env:     map[string]string{"DEMO_TOOLS_ENABLED": "yes please"},
			wantErr: true,
		},
		{
			name:    "rejects a non-numeric port",
			env:     map[string]string{"APP_PORT": "http"},
			wantErr: true,
		},
		{
			name:    "rejects a port outside the valid range",
			env:     map[string]string{"APP_PORT": "70000"},
			wantErr: true,
		},
		{
			name:    "rejects a zero port",
			env:     map[string]string{"APP_PORT": "0"},
			wantErr: true,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Every key is set explicitly — including to "" — so the developer's
			// own shell cannot leak into the defaults case. t.Setenv restores
			// the previous value, which rules out t.Parallel here.
			for _, key := range []string{"APP_ENVIRONMENT", "APP_AUTH_RATE_LIMIT_PER_MINUTE", "APP_NAME", "APP_VERSION", "APP_PORT", "APP_ALLOWED_ORIGINS", "DEMO_TOOLS_ENABLED"} {
				t.Setenv(key, tt.env[key])
			}

			got, err := LoadAppConfig()

			if tt.wantErr {
				assert.Error(t, err)
				assert.Nil(t, got)
				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.want, *got)
		})
	}
}
