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
	public := insertVisibilityFixture(t, db, "public", randomJoinCode(), insertVisibilityStaff(t, db), "ZY")
	other := randomJoinCode()

	held := make([]string, session.MaxUnlockedCodes)
	for i := range held {
		held[i] = randomJoinCode()
	}

	tests := []struct {
		name        string
		code        string
		wantID      string
		headers     map[string]string
		status      int
		wantExpired []string
	}{
		{name: "lowercase code with no cookie", code: strings.ToLower(f.code), wantID: f.tournamentID.String(), status: http.StatusOK},
		{name: "stored code in its own case", code: f.code, wantID: f.tournamentID.String(), status: http.StatusOK},
		{
			// Leaving other codes' cookies alone is what lets concurrent unlocks all land.
			name: "an earlier code is left untouched", code: f.code, wantID: f.tournamentID.String(), headers: unlockCookie(other),
			status: http.StatusOK,
		},
		{name: "a repeated code is set again", code: f.code, wantID: f.tournamentID.String(), headers: unlockCookie(f.code, other), status: http.StatusOK},
		{
			name: "the oldest code expires at the cap", code: f.code, wantID: f.tournamentID.String(), headers: unlockCookie(held...),
			status: http.StatusOK, wantExpired: held[:1],
		},
		{name: "public code sets no cookie", code: public.code, wantID: public.tournamentID.String(), status: http.StatusOK},
		{name: "unknown code", code: randomJoinCode(), headers: unlockCookie(other), status: http.StatusNotFound},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := testkit.New(t).
				Request(testkit.Request{App: app, Route: "/api/v1/tournaments/code/" + tt.code, Headers: tt.headers}).
				AssertStatus(tt.status)

			cookies := result.Cookies()
			if tt.status != http.StatusOK {
				assert.Empty(t, cookies)
				return
			}

			result.AssertField("id", tt.wantID)
			if tt.code == public.code {
				assert.Empty(t, cookies)
				return
			}
			require.NotEmpty(t, cookies)
			set := cookies[0]
			assert.Equal(t, session.UnlockedCodeCookiePrefix+f.code, set.Name)
			assert.NotEmpty(t, set.Value)
			assert.Zero(t, set.MaxAge)
			assert.True(t, set.Expires.IsZero(), "cookie must outlive the session only through the browser, not an expiry")

			var expired []string
			for _, cookie := range cookies[1:] {
				assert.Negative(t, cookie.MaxAge)
				expired = append(expired, strings.TrimPrefix(cookie.Name, session.UnlockedCodeCookiePrefix))
			}
			assert.Equal(t, tt.wantExpired, expired)

			for _, cookie := range cookies {
				assert.Equal(t, "/", cookie.Path)
				assert.True(t, cookie.HttpOnly)
				assert.Equal(t, http.SameSiteLaxMode, cookie.SameSite)
				assert.True(t, cookie.Secure, "the test app runs outside dev")
			}
		})
	}
}
