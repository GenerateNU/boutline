package config

import (
	"errors"
	"fmt"
	"strings"

	"github.com/go-playground/validator/v10"
)

const (
	DefaultAppName                = "boutline"
	DefaultAppVersion             = "dev"
	DefaultAppPort                = 8000
	DefaultAuthRateLimitPerMinute = 10
	// DevAllowedOrigins is only used where APP_ENVIRONMENT=dev is set explicitly.
	DevAllowedOrigins = "*"
)

type AppConfig struct {
	Name           string `validate:"required"`
	Version        string `validate:"required"`
	Port           int    `validate:"required,gt=0,lte=65535"`
	AllowedOrigins string `validate:"required"`
	// Per-email cap on failed login and signup attempts.
	AuthRateLimitPerMinute int `validate:"gt=0"`
	// Off unless DEMO_TOOLS_ENABLED is set, so a deploy never exposes demo routes by accident.
	DemoToolsEnabled bool
}

func LoadAppConfig() (*AppConfig, error) {
	port, err := intEnv("APP_PORT", DefaultAppPort)
	if err != nil {
		return nil, err
	}

	demoToolsEnabled, err := boolEnv("DEMO_TOOLS_ENABLED", false)
	if err != nil {
		return nil, err
	}

	allowedOrigins, err := loadAllowedOrigins()
	if err != nil {
		return nil, err
	}

	authRateLimit, err := intEnv("APP_AUTH_RATE_LIMIT_PER_MINUTE", DefaultAuthRateLimitPerMinute)
	if err != nil {
		return nil, err
	}

	cfg := &AppConfig{
		Name:                   stringEnv("APP_NAME", DefaultAppName),
		Version:                stringEnv("APP_VERSION", DefaultAppVersion),
		Port:                   port,
		AllowedOrigins:         allowedOrigins,
		AuthRateLimitPerMinute: authRateLimit,
		DemoToolsEnabled:       demoToolsEnabled,
	}

	if err := validator.New().Struct(cfg); err != nil {
		return nil, fmt.Errorf("invalid AppConfig: %w", err)
	}

	return cfg, nil
}

func loadAllowedOrigins() (string, error) {
	dev := explicitDev()

	origins := stringEnv("APP_ALLOWED_ORIGINS", "")
	if origins == "" {
		if !dev {
			return "", errors.New("APP_ALLOWED_ORIGINS must be set unless APP_ENVIRONMENT=dev")
		}
		return DevAllowedOrigins, nil
	}

	for _, origin := range strings.Split(origins, ",") {
		if strings.TrimSpace(origin) == "*" && !dev {
			return "", errors.New("APP_ALLOWED_ORIGINS=* requires APP_ENVIRONMENT=dev")
		}
	}

	return origins, nil
}
