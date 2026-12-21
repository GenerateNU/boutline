package user

import (
	"context"

	"boutline/internal/errs"
	"boutline/internal/session"

	"github.com/google/uuid"
)

// requireSelf: there is no global admin, so account routes are self-only.
func requireSelf(ctx context.Context, id uuid.UUID) error {
	caller, ok := session.UserIDFrom(ctx)
	if !ok || caller != id {
		return errs.Public("you can only access your own account", errs.ErrForbidden)
	}

	return nil
}
