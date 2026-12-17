package user

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"net/http"
	"strings"
	"time"

	"boutline/internal/config"
	"boutline/internal/ratelimit"
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
)

// LoginRules are the limits on POST /auth/login.
type LoginRules struct {
	PerIP           ratelimit.Rule
	FailuresByEmail ratelimit.Rule
}

func LoginRulesFrom(cfg config.RateLimitConfig) LoginRules {
	return LoginRules{
		PerIP:           ratelimit.Rule{Limit: cfg.LoginAttemptsPerIP, Window: time.Minute},
		FailuresByEmail: ratelimit.Rule{Limit: cfg.LoginFailuresPerEmail, Window: 15 * time.Minute},
	}
}

type rateLimitedUserService struct {
	UserService
	guard *ratelimit.Guard
	rules LoginRules
}

// NewRateLimitedUserService limits login per IP, counting every attempt, and
// per email, counting only failures so a typo now doesn't count against a later
// login; a success clears the email's failures. Unknown emails count the same
// as known ones, so the limit doesn't reveal which emails have accounts.
func NewRateLimitedUserService(inner UserService, guard *ratelimit.Guard, rules LoginRules) UserService {
	return &rateLimitedUserService{UserService: inner, guard: guard, rules: rules}
}

func (s *rateLimitedUserService) Login(ctx context.Context, input *UserLoginInput) (*UserAuthOutput, error) {
	if ip := session.ClientIPFrom(ctx); ip != "" {
		if err := s.guard.Take(ctx, "ratelimit:login:ip:"+ip, s.rules.PerIP); err != nil {
			return nil, err
		}
	}

	emailKey := loginEmailKey(input.Body.Email)
	if err := s.guard.Check(ctx, emailKey, s.rules.FailuresByEmail); err != nil {
		return nil, err
	}

	out, err := s.UserService.Login(ctx, input)
	var status huma.StatusError
	switch {
	case err == nil:
		s.guard.Reset(ctx, emailKey)
	case errors.As(err, &status) && status.GetStatus() == http.StatusUnauthorized:
		s.guard.Record(ctx, emailKey, s.rules.FailuresByEmail)
	}

	return out, err
}

// The email is hashed so Redis never holds addresses.
func loginEmailKey(email string) string {
	sum := sha256.Sum256([]byte(strings.ToLower(strings.TrimSpace(email))))
	return "ratelimit:login:email:" + hex.EncodeToString(sum[:])
}
