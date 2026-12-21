package tests

import (
	"net/http"
	"testing"

	"boutline/internal/features/user"
	"boutline/internal/server"
	"boutline/internal/tests/testkit"
	"boutline/internal/tests/testkit/fakes"

	"github.com/gofiber/fiber/v2"
)

const rateLimitedAttempts = 2

func newRateLimitedApp() *fiber.App {
	cfg := fakes.TestConfiguration()
	cfg.App.AuthRateLimitPerMinute = rateLimitedAttempts
	return server.CreateApp(cfg, nil, nil)
}

// An empty password fails validation before the service runs, so no DB is needed.
func invalidLogin(email string) map[string]any {
	return map[string]any{"email": email, "password": ""}
}

func TestAuthRateLimit(t *testing.T) {
	t.Parallel()

	const limited = "Limited@Example.com"

	type step struct {
		name       string
		route      string
		method     testkit.HTTPMethod
		body       any
		wantStatus int
		wantLimit  bool
	}

	steps := []step{
		{name: "first failed login", route: user.AuthLoginPath, method: testkit.POST, body: invalidLogin(limited), wantStatus: http.StatusUnprocessableEntity},
		{name: "second failed login", route: user.AuthLoginPath, method: testkit.POST, body: invalidLogin(limited), wantStatus: http.StatusUnprocessableEntity},
		{name: "third attempt is limited", route: user.AuthLoginPath, method: testkit.POST, body: invalidLogin(limited), wantStatus: http.StatusTooManyRequests, wantLimit: true},
		{name: "email match ignores case and spaces", route: user.AuthLoginPath, method: testkit.POST, body: invalidLogin("  limited@example.com "), wantStatus: http.StatusTooManyRequests, wantLimit: true},
		{name: "signup shares the budget", route: user.AuthSignupPath, method: testkit.POST, body: map[string]any{"email": limited}, wantStatus: http.StatusTooManyRequests, wantLimit: true},
		{name: "other email is not limited", route: user.AuthLoginPath, method: testkit.POST, body: invalidLogin("other@example.com"), wantStatus: http.StatusUnprocessableEntity},
		{name: "healthcheck is not limited", route: "/healthcheck", method: testkit.GET, wantStatus: http.StatusOK},
	}

	// Steps run in order against one app, since each one spends the budget.
	app := newRateLimitedApp()
	for _, s := range steps {
		t.Run(s.name, func(t *testing.T) {
			result := testkit.New(t).
				Request(testkit.Request{App: app, Route: s.route, Method: s.method, Body: s.body}).
				AssertStatus(s.wantStatus)

			if s.wantLimit {
				result.
					AssertHeaderExists("Retry-After").
					AssertHeader("Content-Type", "application/problem+json").
					AssertField("status", float64(http.StatusTooManyRequests)).
					AssertField("title", "Too Many Requests").
					AssertField("detail", "too many attempts; try again in a minute")
			}
		})
	}
}

func TestAuthRateLimitIgnoresPreflight(t *testing.T) {
	t.Parallel()

	app := newRateLimitedApp()
	headers := map[string]string{
		"Origin":                        "http://localhost:3000",
		"Access-Control-Request-Method": "POST",
	}

	for range rateLimitedAttempts + 1 {
		testkit.New(t).
			Request(testkit.Request{App: app, Route: user.AuthLoginPath, Method: http.MethodOptions, Headers: headers}).
			AssertStatus(http.StatusNoContent)
	}

	testkit.New(t).
		Request(testkit.Request{App: app, Route: user.AuthLoginPath, Method: testkit.POST, Body: invalidLogin("a@example.com")}).
		AssertStatus(http.StatusUnprocessableEntity)
}
