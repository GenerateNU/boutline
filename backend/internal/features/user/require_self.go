package user

import (
	"context"

	"boutline/internal/errs"
	"boutline/internal/session"

	"github.com/google/uuid"
)

// requireSelf refuses a change to any account but the caller's own. Another
// user's ID is a 403 whether or not it exists, so the check reveals nothing.
func requireSelf(ctx context.Context, id uuid.UUID) error {
	if caller, ok := session.UserIDFrom(ctx); !ok || caller != id {
		return errs.Public("you can only change your own account", errs.ErrForbidden)
	}

	return nil
}
