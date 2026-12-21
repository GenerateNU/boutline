package middlewares_test

import (
	"cmp"
	"context"
	"errors"
	"net/http"
	"testing"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/user"
	"boutline/internal/server/middlewares"
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const testSecret = "middleware-test-jwt-secret-of-32-bytes+"

type fakeLookup struct {
	versions map[uuid.UUID]int
	err      error
	calls    int
}

func (f *fakeLookup) TokenVersion(_ context.Context, id uuid.UUID) (int, error) {
	f.calls++
	if f.err != nil {
		return 0, f.err
	}
	version, ok := f.versions[id]
	if !ok {
		return 0, errs.ErrNotFound
	}
	return version, nil
}

type echoOutput struct {
	Body struct {
		Caller string `json:"caller"`
	}
}

func newAPI(t *testing.T, lookup *fakeLookup) humatest.TestAPI {
	t.Helper()

	_, api := humatest.New(t)
	api.UseMiddleware(middlewares.NewAuthMiddleware(api, user.NewUserTokenManager(testSecret, time.Hour), lookup))

	echo := func(ctx context.Context, _ *struct{}) (*echoOutput, error) {
		out := &echoOutput{}
		out.Body.Caller = "anonymous"
		if id, ok := session.UserIDFrom(ctx); ok {
			out.Body.Caller = id.String()
		}
		return out, nil
	}
	huma.Register(api, huma.Operation{
		OperationID: "protectedEcho", Method: http.MethodGet, Path: "/protected", Security: user.UserBearerSecurity(),
	}, echo)
	huma.Register(api, huma.Operation{
		OperationID: "publicEcho", Method: http.MethodGet, Path: "/public", Security: []map[string][]string{},
	}, echo)

	return api
}

func TestAuthMiddleware(t *testing.T) {
	t.Parallel()

	known := uuid.New()
	missing := uuid.New()
	// known has signed out once, so only tokens at version 1 still work.
	const knownVersion = 1
	tokens := user.NewUserTokenManager(testSecret, time.Hour)
	bearerAt := func(manager *user.UserTokenManager, id uuid.UUID, version int) string {
		token, err := manager.IssueToken(id, version)
		require.NoError(t, err)
		return "Bearer " + token
	}
	bearer := func(manager *user.UserTokenManager, id uuid.UUID) string {
		return bearerAt(manager, id, knownVersion)
	}

	tests := []struct {
		name          string
		authorization string
		lookupErr     error
		protected     int
		public        int    // 200 when unset
		wantCaller    string // echoed whenever the response is a 200
		wantLookups   int
	}{
		{name: "no token", protected: http.StatusUnauthorized, wantCaller: "anonymous"},
		{name: "garbage token", authorization: "Bearer garbage", protected: http.StatusUnauthorized, wantCaller: "anonymous"},
		{
			name:          "expired token",
			authorization: bearer(user.NewUserTokenManager(testSecret, -time.Minute), known),
			protected:     http.StatusUnauthorized, wantCaller: "anonymous",
		},
		{
			name:          "forged token",
			authorization: bearer(user.NewUserTokenManager("another-secret-of-at-least-32-bytes", time.Hour), known),
			protected:     http.StatusUnauthorized, wantCaller: "anonymous",
		},
		{
			name:          "garbage token with a failing lookup is a 401 and never looks up",
			authorization: "Bearer garbage", lookupErr: errors.New("db down"),
			protected: http.StatusUnauthorized, wantCaller: "anonymous",
		},
		{
			name:          "valid token for an existing user",
			authorization: bearer(tokens, known),
			protected:     http.StatusOK, wantCaller: known.String(), wantLookups: 1,
		},
		{
			name:          "token from before the user signed out",
			authorization: bearerAt(tokens, known, knownVersion-1),
			protected:     http.StatusUnauthorized, wantCaller: "anonymous", wantLookups: 1,
		},
		{
			name:          "valid token for a missing user",
			authorization: bearer(tokens, missing),
			protected:     http.StatusUnauthorized, wantCaller: "anonymous", wantLookups: 1,
		},
		{
			name:          "valid token with a failing lookup",
			authorization: bearer(tokens, known), lookupErr: errors.New("db down"),
			protected: http.StatusInternalServerError, public: http.StatusInternalServerError, wantLookups: 1,
		},
	}

	for _, tt := range tests {
		for _, route := range []struct {
			path string
			want int
		}{{"/protected", tt.protected}, {"/public", cmp.Or(tt.public, http.StatusOK)}} {
			t.Run(tt.name+" "+route.path, func(t *testing.T) {
				t.Parallel()

				lookup := &fakeLookup{versions: map[uuid.UUID]int{known: knownVersion}, err: tt.lookupErr}
				api := newAPI(t, lookup)

				var args []any
				if tt.authorization != "" {
					args = append(args, "Authorization: "+tt.authorization)
				}
				resp := api.Get(route.path, args...)

				assert.Equal(t, route.want, resp.Code)
				assert.Equal(t, tt.wantLookups, lookup.calls)
				switch route.want {
				case http.StatusOK:
					assert.JSONEq(t, `{"caller":"`+tt.wantCaller+`"}`, resp.Body.String())
				case http.StatusUnauthorized:
					assert.Equal(t, "Bearer", resp.Header().Get("WWW-Authenticate"))
					assert.Contains(t, resp.Body.String(), "unauthorized")
				case http.StatusInternalServerError:
					assert.Empty(t, resp.Header().Get("WWW-Authenticate"))
					assert.Contains(t, resp.Body.String(), "internal server error")
				}
			})
		}
	}
}
