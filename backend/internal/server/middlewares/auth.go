package middlewares

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"strings"

	"boutline/internal/errs"
	"boutline/internal/features/user"
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
)

var (
	errMissingBearerToken = errors.New("missing bearer token")
	errUserNotFound       = errors.New("token user no longer exists")
	errTokenRevoked       = errors.New("token version was revoked")
	errLookupFailed       = errors.New("look up token user")
)

// UserLookup is how the middleware checks that a token's user still exists
// and hasn't revoked it: a missing user is errs.ErrNotFound.
type UserLookup interface {
	TokenVersion(ctx context.Context, id uuid.UUID) (int, error)
}

// NewAuthMiddleware requires a valid bearer token, for a user that still
// exists and whose token_version it carries, on every operation requiresAuth
// selects, and puts the verified user ID and token version on the request
// context for handlers to read with session.UserIDFrom and TokenVersionFrom. A
// public operation still reads a token when one is sent, so it can show
// signed-in callers more; a bad token or a missing user there just leaves the
// request anonymous. A failed user lookup is a 500 on every operation, never a
// 401, so an outage cannot look like a signed-out session, and a public read
// cannot quietly answer a signed-in caller with the anonymous view.
func NewAuthMiddleware(
	api huma.API,
	tokens *user.UserTokenManager,
	users UserLookup,
) func(huma.Context, func(huma.Context)) {
	return func(ctx huma.Context, next func(huma.Context)) {
		userID, version, err := authenticate(ctx, tokens, users)
		withCaller := func() huma.Context {
			signedIn := session.WithTokenVersion(session.WithUserID(ctx.Context(), userID), version)
			return huma.WithContext(ctx, signedIn)
		}

		if !requiresAuth(ctx.Operation()) && !errors.Is(err, errLookupFailed) {
			if err == nil {
				ctx = withCaller()
			}
			next(ctx)
			return
		}

		if err != nil {
			rejectRequest(api, ctx, err)
			return
		}

		next(withCaller())
	}
}

func rejectRequest(api huma.API, ctx huma.Context, cause error) {
	status, detail := http.StatusUnauthorized, "unauthorized"
	if errors.Is(cause, errLookupFailed) {
		status, detail = http.StatusInternalServerError, "internal server error"
		slog.Error("reject request", "err", cause, "path", ctx.URL().Path)
	} else {
		// The reason stays in the log; the client only learns it was rejected.
		slog.Warn("reject request", "err", cause, "path", ctx.URL().Path)
		ctx.SetHeader("WWW-Authenticate", "Bearer")
	}

	if err := huma.WriteErr(api, ctx, status, detail); err != nil {
		slog.Error("write rejection response", "err", err)
	}
}

// ApplyDefaultSecurity runs as an OpenAPI OnAddOperation hook, so every
// documented operation leaves registration with an explicit Security: reads
// public, writes behind a bearer token. An operation that set its own Security
// (user.UserBearerSecurity() on a read, an empty slice on login) keeps it. The
// generated spec and the middleware then read the same value.
func ApplyDefaultSecurity(_ *huma.OpenAPI, op *huma.Operation) {
	if op.Security != nil {
		return
	}
	if op.Method == http.MethodGet || op.Method == http.MethodHead {
		op.Security = []map[string][]string{}
		return
	}
	op.Security = user.UserBearerSecurity()
}

// Security is still nil only for an operation the hook never saw (one
// registered with Hidden: true), and that fails closed rather than open.
func requiresAuth(op *huma.Operation) bool {
	return op.Security == nil || len(op.Security) > 0
}

// authenticate parses the token before looking the user up, so a bad token
// never costs a database round trip.
func authenticate(ctx huma.Context, tokens *user.UserTokenManager, users UserLookup) (uuid.UUID, int, error) {
	scheme, token, found := strings.Cut(ctx.Header("Authorization"), " ")
	token = strings.TrimSpace(token)
	if !found || !strings.EqualFold(scheme, "Bearer") || token == "" {
		return uuid.Nil, 0, errMissingBearerToken
	}

	userID, version, err := tokens.ParseToken(token)
	if err != nil {
		return uuid.Nil, 0, err
	}

	current, err := users.TokenVersion(ctx.Context(), userID)
	if errors.Is(err, errs.ErrNotFound) {
		return uuid.Nil, 0, errUserNotFound
	}
	if err != nil {
		return uuid.Nil, 0, fmt.Errorf("%w: %w", errLookupFailed, err)
	}
	if current != version {
		return uuid.Nil, 0, errTokenRevoked
	}

	return userID, version, nil
}
