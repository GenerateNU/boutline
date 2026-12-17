package test

import (
	"context"
	"net/http"
	"testing"
	"time"

	"boutline/internal/features/user"
	"boutline/internal/ratelimit"
	"boutline/internal/ratelimit/ratelimittest"
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"golang.org/x/crypto/bcrypt"
)

var testLoginRules = user.LoginRules{
	PerIP:           ratelimit.Rule{Limit: 4, Window: time.Minute},
	FailuresByEmail: ratelimit.Rule{Limit: 2, Window: 15 * time.Minute},
}

func newLimitedService(t *testing.T) user.UserService {
	t.Helper()

	hash, err := bcrypt.GenerateFromPassword([]byte("hunter22"), bcrypt.MinCost)
	require.NoError(t, err)
	stored := seeded("ada@example.com", "Ada", "Lovelace")
	stored.Password = string(hash)

	return user.NewRateLimitedUserService(
		user.NewUserService(NewFakeUserRepository(stored), newTestTokens()),
		ratelimit.NewGuard(ratelimittest.NewCounter()),
		testLoginRules,
	)
}

type loginAttempt struct {
	ip       string
	email    string
	password string
	want     int
}

func TestRateLimitedLogin(t *testing.T) {
	t.Parallel()

	const (
		right = "hunter22"
		wrong = "wrong-password"
	)

	tests := []struct {
		name     string
		attempts []loginAttempt
	}{
		{
			name: "refuses an email after its failures reach the limit, even with the right password",
			attempts: []loginAttempt{
				{ip: "198.51.100.1", email: "ada@example.com", password: wrong, want: http.StatusUnauthorized},
				{ip: "198.51.100.2", email: "ADA@example.com", password: wrong, want: http.StatusUnauthorized},
				{ip: "198.51.100.3", email: "ada@example.com", password: right, want: http.StatusTooManyRequests},
			},
		},
		{
			name: "a success clears the email's failures",
			attempts: []loginAttempt{
				{ip: "198.51.100.1", email: "ada@example.com", password: wrong, want: http.StatusUnauthorized},
				{ip: "198.51.100.1", email: "ada@example.com", password: right, want: http.StatusOK},
				{ip: "198.51.100.1", email: "ada@example.com", password: wrong, want: http.StatusUnauthorized},
				{ip: "198.51.100.1", email: "ada@example.com", password: right, want: http.StatusOK},
			},
		},
		{
			name: "counts an unknown email's failures the same way",
			attempts: []loginAttempt{
				{ip: "198.51.100.1", email: "nobody@example.com", password: wrong, want: http.StatusUnauthorized},
				{ip: "198.51.100.2", email: "nobody@example.com", password: wrong, want: http.StatusUnauthorized},
				{ip: "198.51.100.3", email: "nobody@example.com", password: wrong, want: http.StatusTooManyRequests},
			},
		},
		{
			name: "refuses an IP past its attempts, across emails",
			attempts: []loginAttempt{
				{ip: "198.51.100.9", email: "a@example.com", password: wrong, want: http.StatusUnauthorized},
				{ip: "198.51.100.9", email: "b@example.com", password: wrong, want: http.StatusUnauthorized},
				{ip: "198.51.100.9", email: "c@example.com", password: wrong, want: http.StatusUnauthorized},
				{ip: "198.51.100.9", email: "ada@example.com", password: right, want: http.StatusOK},
				{ip: "198.51.100.9", email: "ada@example.com", password: right, want: http.StatusTooManyRequests},
				{ip: "198.51.100.10", email: "ada@example.com", password: right, want: http.StatusOK},
			},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			service := newLimitedService(t)
			for i, attempt := range tt.attempts {
				ctx := session.WithClientIP(t.Context(), attempt.ip)
				_, err := service.Login(ctx, &user.UserLoginInput{
					Body: user.UserLoginBody{Email: attempt.email, Password: attempt.password},
				})

				got := http.StatusOK
				if err != nil {
					got, _ = apiError(t, err)
				}
				assert.Equal(t, attempt.want, got, "attempt %d", i+1)
			}
		})
	}
}

func TestRateLimitedLoginEndpointSendsRetryAfter(t *testing.T) {
	t.Parallel()

	_, api := humatest.New(t)
	api.UseMiddleware(func(ctx huma.Context, next func(huma.Context)) {
		next(huma.WithContext(ctx, session.WithClientIP(ctx.Context(), "198.51.100.1")))
	})
	user.RegisterUserService(api, newLimitedService(t))

	body := map[string]any{"email": "ada@example.com", "password": "wrong-password"}
	for range testLoginRules.FailuresByEmail.Limit {
		require.Equal(t, http.StatusUnauthorized, api.Post("/api/v1/auth/login", body).Code)
	}

	resp := api.Post("/api/v1/auth/login", body)

	require.Equal(t, http.StatusTooManyRequests, resp.Code, "body: %s", resp.Body)
	assert.Equal(t, "900", resp.Header().Get("Retry-After"))
	assert.Equal(t, "too many attempts, try again later", decodeBody(t, resp.Body.Bytes())["detail"])
}

// Signup isn't limited.
func TestRateLimitedServiceLeavesSignupAlone(t *testing.T) {
	t.Parallel()

	service := newLimitedService(t)
	ctx := session.WithClientIP(context.Background(), "198.51.100.1")
	for i := range testLoginRules.PerIP.Limit + 2 {
		_, err := service.Signup(ctx, createInput("new"+string(rune('a'+i))+"@example.com", "New", "User"))
		require.NoError(t, err)
	}
}
