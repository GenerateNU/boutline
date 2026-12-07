package session

import (
	"cmp"
	"context"
	"maps"
	"net/http"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"
)

// Each unlocked code gets its own cookie, named for the code and valued with the
// unlock time in Unix milliseconds. Concurrent lookups of different codes then
// each set their own cookie, where one shared cookie would keep only whichever
// response arrived last.
const (
	UnlockedCodeCookiePrefix = "boutline_unlocked_code_"
	MaxUnlockedCodes         = 20
)

var unlockedCodePattern = regexp.MustCompile(`^[A-Z0-9]{1,16}$`)

type unlockedCodesKey struct{}

// WithUnlockedCodes holds every code the viewer's cookies name, newest first, so
// UnlockCookies can expire the ones past the cap.
func WithUnlockedCodes(ctx context.Context, codes []string) context.Context {
	return context.WithValue(ctx, unlockedCodesKey{}, codes)
}

// UnlockedCodesFrom returns the newest join codes the viewer unlocked, up to the
// cap, or nil when none.
func UnlockedCodesFrom(ctx context.Context) []string {
	codes := allUnlockedCodes(ctx)
	return codes[:min(len(codes), MaxUnlockedCodes)]
}

func allUnlockedCodes(ctx context.Context) []string {
	codes, _ := ctx.Value(unlockedCodesKey{}).([]string)
	return codes
}

// ParseUnlockedCodes is lenient: cookies are client-controlled, so one that does
// not name a plausible code with a valid unlock time is dropped rather than
// rejected.
func ParseUnlockedCodes(cookies []*http.Cookie) []string {
	unlockedAt := map[string]int64{}
	for _, cookie := range cookies {
		code, ok := strings.CutPrefix(cookie.Name, UnlockedCodeCookiePrefix)
		if !ok || !unlockedCodePattern.MatchString(code) {
			continue
		}
		at, err := strconv.ParseInt(cookie.Value, 10, 64)
		if err != nil {
			continue
		}
		if seen, ok := unlockedAt[code]; !ok || at > seen {
			unlockedAt[code] = at
		}
	}

	codes := slices.Collect(maps.Keys(unlockedAt))
	slices.SortFunc(codes, func(a, b string) int {
		return cmp.Or(cmp.Compare(unlockedAt[b], unlockedAt[a]), strings.Compare(a, b))
	})
	return codes
}

// UnlockCookies marks code as the newest unlock and expires every other code past the
// newest MaxUnlockedCodes-1, so each response leaves the viewer at most MaxUnlockedCodes.
// Unlocks racing in parallel can briefly leave more, which reads cap and the next unlock trims.
func UnlockCookies(ctx context.Context, code string, now time.Time, secure bool) []http.Cookie {
	code = strings.ToUpper(code)
	cookies := []http.Cookie{unlockedCodeCookie(code, strconv.FormatInt(now.UnixMilli(), 10), 0, secure)}

	kept := 1
	for _, existing := range allUnlockedCodes(ctx) {
		if existing == code {
			continue
		}
		if kept < MaxUnlockedCodes {
			kept++
			continue
		}
		cookies = append(cookies, unlockedCodeCookie(existing, "", -1, secure))
	}
	return cookies
}

// A session cookie that holds only a join code the viewer already knows.
func unlockedCodeCookie(code, value string, maxAge int, secure bool) http.Cookie {
	return http.Cookie{
		Name:     UnlockedCodeCookiePrefix + code,
		Value:    value,
		Path:     "/",
		MaxAge:   maxAge,
		Secure:   secure,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	}
}
