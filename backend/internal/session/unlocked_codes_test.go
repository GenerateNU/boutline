package session_test

import (
	"fmt"
	"net/http"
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

func TestParseUnlockedCodes(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name  string
		value string
		want  []string
	}{
		{name: "empty", value: "", want: nil},
		{name: "junk parts", value: "W9TXH3..!!. ,AB2CDE.THISCODEISWAYTOOLONG", want: []string{"W9TXH3"}},
		{name: "lowercase and spaces", value: " w9txh3 .ab2cde", want: []string{"W9TXH3", "AB2CDE"}},
		{name: "duplicates keep the first", value: "AAA.BBB.aaa.CCC.BBB", want: []string{"AAA", "BBB", "CCC"}},
		{
			name:  "stops at the cap",
			value: "C0.C1.C2.C3.C4.C5.C6.C7.C8.C9.C10.C11.C12.C13.C14.C15.C16.C17.C18.C19.C20.C21",
			want:  codeRange(session.MaxUnlockedCodes),
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			assert.Equal(t, tt.want, session.ParseUnlockedCodes(tt.value))
		})
	}
}

func TestRememberUnlockedCode(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name  string
		codes []string
		code  string
		want  []string
	}{
		{name: "new code goes first", codes: []string{"AAA", "BBB"}, code: "CCC", want: []string{"CCC", "AAA", "BBB"}},
		{name: "repeat moves to the front", codes: []string{"AAA", "BBB", "CCC"}, code: "CCC", want: []string{"CCC", "AAA", "BBB"}},
		{name: "code is uppercased", codes: []string{"AAA"}, code: "aaa", want: []string{"AAA"}},
		{
			name:  "cap drops the oldest",
			codes: codeRange(session.MaxUnlockedCodes),
			code:  "NEW",
			want:  append([]string{"NEW"}, codeRange(session.MaxUnlockedCodes-1)...),
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			input := append([]string(nil), tt.codes...)

			assert.Equal(t, tt.want, session.RememberUnlockedCode(tt.codes, tt.code))
			assert.Equal(t, input, tt.codes)
		})
	}
}

func TestNewUnlockedCodesCookie(t *testing.T) {
	t.Parallel()

	cookie := session.NewUnlockedCodesCookie([]string{"W9TXH3", "AB2CDE"})

	assert.Equal(t, "boutline_unlocked_tournaments", cookie.Name)
	assert.Equal(t, "W9TXH3.AB2CDE", cookie.Value)
	assert.Equal(t, "/", cookie.Path)
	assert.True(t, cookie.HttpOnly)
	assert.Equal(t, http.SameSiteLaxMode, cookie.SameSite)
	assert.Zero(t, cookie.MaxAge)
	assert.Equal(t, time.Time{}, cookie.Expires)
	assert.False(t, cookie.Secure)
}
