package tournamentuser

import (
	"context"

	"boutline/internal/errs"
	"boutline/internal/session"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// VisibleTournament keeps rows whose tournament is public, was unlocked with its join code, or has the caller as a
// member. List queries and the by-ID reads (GetVisible...ByID repository methods) apply it, while writes and role
// checks use unscoped lookups so an off-staff writer still gets 403 rather than 404.
func VisibleTournament(ctx context.Context, tournamentIDColumn string) func(*gorm.DB) *gorm.DB {
	return func(db *gorm.DB) *gorm.DB {
		condition := "visible_t.visibility = ?"
		args := []any{"public"}

		if codes := session.UnlockedCodesFrom(ctx); len(codes) > 0 {
			condition += " OR visible_t.code IN ?"
			args = append(args, codes)
		}
		if caller, ok := session.UserIDFrom(ctx); ok {
			condition += ` OR EXISTS (SELECT 1 FROM tournament_users visible_tu
				WHERE visible_tu.tournament_id = visible_t.id AND visible_tu.user_id = ?)`
			args = append(args, caller)
		}

		return db.Where(
			"EXISTS (SELECT 1 FROM tournaments visible_t WHERE visible_t.id = "+tournamentIDColumn+" AND ("+condition+"))",
			args...,
		)
	}
}

// RequireVisible is a 404 rather than a 403 so a hidden tournament looks the
// same as one that doesn't exist.
func RequireVisible(ctx context.Context, memberships AccessLookup, tournamentID uuid.UUID) error {
	visible, err := memberships.IsTournamentVisible(ctx, tournamentID)
	if err != nil {
		return err
	}
	if !visible {
		return errs.Public("not found", errs.ErrNotFound)
	}

	return nil
}
