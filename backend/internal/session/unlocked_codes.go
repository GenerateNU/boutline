package session

import (
	"context"
	"net/http"
	"regexp"
	"slices"
	"strings"
)

const (
	UnlockedCodesCookieName = "boutline_unlocked_tournaments"
	MaxUnlockedCodes        = 20
)

// Codes are joined by "." because it is outside the code alphabet, and a comma
// or space would make net/http quote the cookie value.
const unlockedCodesSeparator = "."

var unlockedCodePattern = regexp.MustCompile(`^[A-Z0-9]{1,16}$`)

type unlockedCodesKey struct{}

func WithUnlockedCodes(ctx context.Context, codes []string) context.Context {
	return context.WithValue(ctx, unlockedCodesKey{}, codes)
}

// UnlockedCodesFrom returns the join codes the viewer unlocked, newest first,
// or nil when none.
func UnlockedCodesFrom(ctx context.Context) []string {
	codes, _ := ctx.Value(unlockedCodesKey{}).([]string)
	return codes
}

// ParseUnlockedCodes is lenient: the cookie is client-controlled, so anything
// that is not a plausible code is dropped rather than rejected.
func ParseUnlockedCodes(value string) []string {
	var codes []string
	for part := range strings.SplitSeq(value, unlockedCodesSeparator) {
		code := strings.ToUpper(strings.TrimSpace(part))
		if !unlockedCodePattern.MatchString(code) || slices.Contains(codes, code) {
			continue
		}
		codes = append(codes, code)
		if len(codes) == MaxUnlockedCodes {
			break
		}
	}
	return codes
}

// RememberUnlockedCode returns a new slice with code first, its earlier copy
// removed, and the oldest codes dropped past the cap.
func RememberUnlockedCode(codes []string, code string) []string {
	code = strings.ToUpper(code)
	remembered := make([]string, 0, min(len(codes)+1, MaxUnlockedCodes))
	remembered = append(remembered, code)
	for _, existing := range codes {
		if existing != code && len(remembered) < MaxUnlockedCodes {
			remembered = append(remembered, existing)
		}
	}
	return remembered
}

// A session cookie that holds only join codes the viewer already knows.
func NewUnlockedCodesCookie(codes []string) http.Cookie {
	return http.Cookie{
		Name:     UnlockedCodesCookieName,
		Value:    strings.Join(codes, unlockedCodesSeparator),
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	}
}
