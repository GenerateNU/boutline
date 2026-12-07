package tests

import (
	"net/http"
	"strings"
	"testing"

	"boutline/internal/session"
	"boutline/internal/tests/testkit"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestTournamentCodeLookupRemembersTheCode(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	f := insertVisibilityFixture(t, db, "private", randomJoinCode(), insertVisibilityStaff(t, db), "ZZ")
	other := randomJoinCode()

	tests := []struct {
		name       string
		code       string
		headers    map[string]string
		status     int
		wantCookie string
	}{
		{name: "lowercase code with no cookie", code: strings.ToLower(f.code), status: http.StatusOK, wantCookie: f.code},
		{name: "stored code in its own case", code: f.code, status: http.StatusOK, wantCookie: f.code},
		{
			name: "an earlier code moves behind the new one", code: f.code, headers: unlockCookie(other),
			status: http.StatusOK, wantCookie: f.code + "." + other,
		},
		{
			name: "a repeated code moves to the front without duplicating", code: f.code, headers: unlockCookie(other, f.code),
			status: http.StatusOK, wantCookie: f.code + "." + other,
		},
		{name: "unknown code", code: randomJoinCode(), headers: unlockCookie(other), status: http.StatusNotFound},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := testkit.New(t).
				Request(testkit.Request{App: app, Route: "/api/v1/tournaments/code/" + tt.code, Headers: tt.headers}).
				AssertStatus(tt.status)

			cookie := result.Cookie(session.UnlockedCodesCookieName)
			if tt.wantCookie == "" {
				assert.Nil(t, cookie)
				return
			}

			result.AssertField("id", f.tournamentID.String())
			require.NotNil(t, cookie, "no %s cookie was set", session.UnlockedCodesCookieName)
			assert.Equal(t, tt.wantCookie, cookie.Value)
			assert.Equal(t, "/", cookie.Path)
			assert.True(t, cookie.HttpOnly)
			assert.Equal(t, http.SameSiteLaxMode, cookie.SameSite)
			assert.False(t, cookie.Secure)
			assert.Zero(t, cookie.MaxAge)
			assert.True(t, cookie.Expires.IsZero(), "cookie must outlive the session only through the browser, not an expiry")
		})
	}
}
