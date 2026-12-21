package tests

import (
	"net/http"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/stretchr/testify/require"
)

func bearer(token string) map[string]string {
	return map[string]string{"Authorization": "Bearer " + token}
}

func authToken(t *testing.T, app *fiber.App, route string, body any, headers map[string]string, wantStatus int) string {
	t.Helper()

	got := testkit.New(t).
		Request(testkit.Request{App: app, Route: route, Method: testkit.POST, Body: body, Headers: headers}).
		AssertStatus(wantStatus).
		GetBody()
	token, ok := got["token"].(string)
	require.True(t, ok, "no token in %v", got)

	return token
}

// Signs up its own user: logging out a seeded one would revoke the tokens the
// other tests mint for it.
func TestLogoutRevokesEveryTokenAndRefreshAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	email := "logout-" + uuid.NewString() + "@example.com"
	t.Cleanup(func() { db.Exec("DELETE FROM users WHERE email = ?", email) })

	credentials := map[string]any{"email": email, "password": "password123"}
	signup := map[string]any{"email": email, "password": "password123", "firstName": "Log", "lastName": "Out"}
	phone := authToken(t, app, "/api/v1/auth/signup", signup, nil, http.StatusCreated)
	laptop := authToken(t, app, "/api/v1/auth/login", credentials, nil, http.StatusOK)
	refreshed := authToken(t, app, "/api/v1/auth/refresh", nil, bearer(laptop), http.StatusOK)

	me := func(token string, want int) {
		t.Helper()
		testkit.New(t).
			Request(testkit.Request{App: app, Route: "/api/v1/auth/me", Method: testkit.GET, Headers: bearer(token)}).
			AssertStatus(want)
	}
	for _, token := range []string{phone, laptop, refreshed} {
		me(token, http.StatusOK)
	}

	testkit.New(t).
		Request(testkit.Request{App: app, Route: "/api/v1/auth/logout", Method: testkit.POST, Headers: bearer(phone)}).
		AssertStatus(http.StatusNoContent)

	for _, token := range []string{phone, laptop, refreshed} {
		me(token, http.StatusUnauthorized)
	}
	testkit.New(t).
		Request(testkit.Request{App: app, Route: "/api/v1/auth/refresh", Method: testkit.POST, Headers: bearer(refreshed)}).
		AssertStatus(http.StatusUnauthorized)

	me(authToken(t, app, "/api/v1/auth/login", credentials, nil, http.StatusOK), http.StatusOK)
}
