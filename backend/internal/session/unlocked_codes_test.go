package session_test

import (
	"fmt"
	"net/http"
	"strconv"
	"testing"
	"time"

	"boutline/internal/session"

	"github.com/stretchr/testify/assert"
)

func codeRange(n int) []string {
	codes := make([]string, n)
	for i := range codes {
		codes[i] = fmt.Sprintf("C%d", i)
	}
	return codes
}

func unlockCookie(code string, at int64) *http.Cookie {
	return &http.Cookie{Name: session.UnlockedCodeCookiePrefix + code, Value: strconv.FormatInt(at, 10)}
}

func TestParseUnlockedCodes(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name    string
		cookies []*http.Cookie
		want    []string
	}{
		{name: "no cookies", want: nil},
		{
			name:    "newest first",
			cookies: []*http.Cookie{unlockCookie("AAA", 1), unlockCookie("CCC", 3), unlockCookie("BBB", 2)},
			want:    []string{"CCC", "BBB", "AAA"},
		},
		{
			name: "junk is dropped",
			cookies: []*http.Cookie{
				{Name: "boutline_session", Value: "1"},
				{Name: session.UnlockedCodeCookiePrefix + "w9txh3", Value: "1"},
				{Name: session.UnlockedCodeCookiePrefix + "THISCODEISWAYTOOLONG", Value: "1"},
				{Name: session.UnlockedCodeCookiePrefix + "AB2CDE", Value: "soon"},
				unlockCookie("W9TXH3", 1),
			},
			want: []string{"W9TXH3"},
		},
		{
			name:    "a repeated code keeps its newest time",
			cookies: []*http.Cookie{unlockCookie("AAA", 1), unlockCookie("BBB", 2), unlockCookie("AAA", 3)},
			want:    []string{"AAA", "BBB"},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			assert.Equal(t, tt.want, session.ParseUnlockedCodes(tt.cookies))
		})
	}
}

func TestUnlockedCodesFromStopsAtTheCap(t *testing.T) {
	t.Parallel()

	ctx := session.WithUnlockedCodes(t.Context(), codeRange(session.MaxUnlockedCodes+2))

	assert.Equal(t, codeRange(session.MaxUnlockedCodes), session.UnlockedCodesFrom(ctx))
}

func TestUnlockCookies(t *testing.T) {
	t.Parallel()

	now := time.UnixMilli(1_700_000_000_000)

	tests := []struct {
		name    string
		codes   []string
		code    string
		secure  bool
		set     string
		expired []string
	}{
		{name: "no earlier codes", code: "AAA", set: "AAA"},
		{name: "secure", code: "AAA", secure: true, set: "AAA"},
		{name: "code is uppercased", codes: []string{"BBB"}, code: "aaa", set: "AAA"},
		{name: "a repeat under the cap expires nothing", codes: codeRange(session.MaxUnlockedCodes), code: "C5", set: "C5"},
		{
			name:    "the oldest past the cap expire",
			codes:   codeRange(session.MaxUnlockedCodes + 1),
			code:    "NEW",
			set:     "NEW",
			secure:  true,
			expired: []string{fmt.Sprintf("C%d", session.MaxUnlockedCodes-1), fmt.Sprintf("C%d", session.MaxUnlockedCodes)},
		},
		{
			name:    "every code past the newest nineteen expires",
			codes:   codeRange(session.MaxUnlockedCodes + 5),
			code:    "NEW",
			set:     "NEW",
			expired: []string{"C19", "C20", "C21", "C22", "C23", "C24"},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			cookies := session.UnlockCookies(session.WithUnlockedCodes(t.Context(), tt.codes), tt.code, now, tt.secure)

			assert.Equal(t, session.UnlockedCodeCookiePrefix+tt.set, cookies[0].Name)
			assert.Equal(t, "1700000000000", cookies[0].Value)
			assert.Zero(t, cookies[0].MaxAge)

			var expired []string
			for _, cookie := range cookies[1:] {
				assert.Negative(t, cookie.MaxAge)
				expired = append(expired, cookie.Name[len(session.UnlockedCodeCookiePrefix):])
			}
			assert.Equal(t, tt.expired, expired)

			for _, cookie := range cookies {
				assert.Equal(t, "/", cookie.Path)
				assert.True(t, cookie.HttpOnly)
				assert.Equal(t, http.SameSiteLaxMode, cookie.SameSite)
				assert.Equal(t, tt.secure, cookie.Secure)
				assert.Equal(t, time.Time{}, cookie.Expires)
			}
		})
	}
}
