package config

import (
	"fmt"

	"github.com/go-playground/validator/v10"
)

const (
	DefaultLoginAttemptsPerIP    = 30
	DefaultLoginFailuresPerEmail = 5
	DefaultCodeLookupsPerIP      = 30
)

// RateLimitConfig holds how many requests each limited route allows. A limit
// of 0 turns that limit off.
type RateLimitConfig struct {
	LoginAttemptsPerIP    int `validate:"gte=0"` // per minute
	LoginFailuresPerEmail int `validate:"gte=0"` // per 15 minutes
	CodeLookupsPerIP      int `validate:"gte=0"` // per minute
	// ProxySecret is shared with the Next.js server, which sends it alongside the
	// visitor's IP. Empty means a forwarded IP is never trusted.
	ProxySecret string `validate:"omitempty,min=32"`
}

func LoadRateLimitConfig() (*RateLimitConfig, error) {
	loginPerIP, err := intEnv("RATE_LIMIT_LOGIN_PER_IP", DefaultLoginAttemptsPerIP)
	if err != nil {
		return nil, err
	}

	loginPerEmail, err := intEnv("RATE_LIMIT_LOGIN_FAILURES_PER_EMAIL", DefaultLoginFailuresPerEmail)
	if err != nil {
		return nil, err
	}

	codePerIP, err := intEnv("RATE_LIMIT_CODE_LOOKUPS_PER_IP", DefaultCodeLookupsPerIP)
	if err != nil {
		return nil, err
	}

	cfg := &RateLimitConfig{
		LoginAttemptsPerIP:    loginPerIP,
		LoginFailuresPerEmail: loginPerEmail,
		CodeLookupsPerIP:      codePerIP,
		ProxySecret:           stringEnv("PROXY_SHARED_SECRET", ""),
	}

	if err := validator.New().Struct(cfg); err != nil {
		return nil, fmt.Errorf("invalid RateLimitConfig: %w", err)
	}

	return cfg, nil
}
