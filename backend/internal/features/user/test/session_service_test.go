package test

import (
	"context"
	"errors"
	"net/http"
	"testing"
	"time"

	"boutline/internal/features/user"
	"boutline/internal/session"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func signedIn(t *testing.T, id uuid.UUID, version int) context.Context {
	t.Helper()

	return session.WithTokenVersion(session.WithUserID(t.Context(), id), version)
}

func TestLogout(t *testing.T) {
	t.Parallel()

	stored := seeded("alex@example.com", "Alex", "Morgan")
	stored.TokenVersion = 3

	tests := []struct {
		name        string
		ctx         func(t *testing.T) context.Context
		repoErr     error
		wantCode    int
		wantVersion int
	}{
		{name: "bumps the caller's token version", ctx: func(t *testing.T) context.Context { return signedIn(t, stored.ID, 3) }, wantVersion: 4},
		{
			name:     "a deleted caller is unauthorized",
			ctx:      func(t *testing.T) context.Context { return signedIn(t, uuid.New(), 0) },
			wantCode: http.StatusUnauthorized, wantVersion: 3,
		},
		{
			name:     "no caller is unauthorized",
			ctx:      func(t *testing.T) context.Context { return t.Context() },
			wantCode: http.StatusUnauthorized, wantVersion: 3,
		},
		{
			name:     "a repository failure is a 500, never a 401",
			ctx:      func(t *testing.T) context.Context { return signedIn(t, stored.ID, 3) },
			repoErr:  errors.New("connection refused"),
			wantCode: http.StatusInternalServerError, wantVersion: 3,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeUserRepository(stored)
			repo.Err = tt.repoErr

			_, err := user.NewUserService(repo, newTestTokens()).Logout(tt.ctx(t), &struct{}{})

			if tt.wantCode != 0 {
				code, _ := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
			} else {
				require.NoError(t, err)
			}
			assert.Equal(t, tt.wantVersion, repo.Users[stored.ID].TokenVersion)
		})
	}
}

func TestRefreshToken(t *testing.T) {
	t.Parallel()

	stored := seeded("alex@example.com", "Alex", "Morgan")
	stored.TokenVersion = 2

	t.Run("issues a fresh token for the caller at the verified version", func(t *testing.T) {
		t.Parallel()

		out, err := user.NewUserService(NewFakeUserRepository(stored), newTestTokens()).
			RefreshToken(signedIn(t, stored.ID, 2), &struct{}{})

		require.NoError(t, err)
		assert.Equal(t, stored.ID.String(), out.Body.User.ID)
		id, version, err := newTestTokens().ParseToken(out.Body.Token)
		require.NoError(t, err)
		assert.Equal(t, stored.ID, id)
		assert.Equal(t, 2, version)
	})

	t.Run("keeps the verified version even when a logout has since bumped it", func(t *testing.T) {
		t.Parallel()

		bumped := stored
		bumped.TokenVersion = 3
		out, err := user.NewUserService(NewFakeUserRepository(bumped), newTestTokens()).
			RefreshToken(signedIn(t, stored.ID, 2), &struct{}{})

		require.NoError(t, err)
		_, version, err := newTestTokens().ParseToken(out.Body.Token)
		require.NoError(t, err)
		assert.Equal(t, 2, version, "the refreshed token must stay revoked")
	})

	for _, tt := range []struct {
		name     string
		ctx      func(t *testing.T) context.Context
		repoErr  error
		wantCode int
	}{
		{name: "a deleted caller is unauthorized", ctx: func(t *testing.T) context.Context { return signedIn(t, uuid.New(), 0) }, wantCode: http.StatusUnauthorized},
		{name: "a caller without a verified version is unauthorized", ctx: func(t *testing.T) context.Context { return session.WithUserID(t.Context(), stored.ID) }, wantCode: http.StatusUnauthorized},
		{
			name:     "a repository failure is a 500, never a 401",
			ctx:      func(t *testing.T) context.Context { return signedIn(t, stored.ID, 2) },
			repoErr:  errors.New("connection refused"),
			wantCode: http.StatusInternalServerError,
		},
	} {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeUserRepository(stored)
			repo.Err = tt.repoErr
			out, err := user.NewUserService(repo, newTestTokens()).RefreshToken(tt.ctx(t), &struct{}{})

			code, _ := apiError(t, err)
			assert.Equal(t, tt.wantCode, code)
			assert.Nil(t, out)
		})
	}
}

func TestTokenVersionClaim(t *testing.T) {
	t.Parallel()

	const secret = "token-version-test-jwt-secret-of-32-bytes"
	tokens := user.NewUserTokenManager(secret, time.Hour)
	id := uuid.New()

	t.Run("round-trips the version", func(t *testing.T) {
		t.Parallel()

		token, err := tokens.IssueToken(id, 7)
		require.NoError(t, err)

		gotID, version, err := tokens.ParseToken(token)
		require.NoError(t, err)
		assert.Equal(t, id, gotID)
		assert.Equal(t, 7, version)
	})

	t.Run("reads a token from before versions existed as version 0", func(t *testing.T) {
		t.Parallel()

		legacy, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.RegisteredClaims{
			Subject:   id.String(),
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Hour)),
		}).SignedString([]byte(secret))
		require.NoError(t, err)

		_, version, err := tokens.ParseToken(legacy)
		require.NoError(t, err)
		assert.Zero(t, version)
	})
}
