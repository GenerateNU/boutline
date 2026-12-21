// Package session carries the caller the auth middleware verified. It imports
// no feature, so any feature can read the caller without an import cycle.
package session

import (
	"context"

	"github.com/google/uuid"
)

type userIDKey struct{}

func WithUserID(ctx context.Context, id uuid.UUID) context.Context {
	return context.WithValue(ctx, userIDKey{}, id)
}

// UserIDFrom returns the caller the auth middleware verified for this request.
func UserIDFrom(ctx context.Context) (uuid.UUID, bool) {
	id, ok := ctx.Value(userIDKey{}).(uuid.UUID)
	return id, ok
}

type tokenVersionKey struct{}

func WithTokenVersion(ctx context.Context, version int) context.Context {
	return context.WithValue(ctx, tokenVersionKey{}, version)
}

// TokenVersionFrom returns the version of the token the auth middleware
// verified, so a refreshed token keeps it rather than reading a newer one that
// a logout since may have set.
func TokenVersionFrom(ctx context.Context) (int, bool) {
	version, ok := ctx.Value(tokenVersionKey{}).(int)
	return version, ok
}
