package scoring

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/bout"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/event"
	"boutline/internal/features/pool"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type ScoringRepository interface {
	CreateScoring(ctx context.Context, scoring *Scoring) error
	CreateDoubleTouch(ctx context.Context, pair []Scoring) error
	GetScoringByID(ctx context.Context, id int64) (*Scoring, error)
	GetVisibleScoringByID(ctx context.Context, id int64) (*Scoring, error)
	ListScoring(ctx context.Context, filter ScoringListFilter) ([]Scoring, int64, error)
	UpdateScoring(ctx context.Context, scoring *Scoring) error
	RevokeScoring(ctx context.Context, scoring *Scoring) error
	ListScoringHistory(ctx context.Context, boutID uuid.UUID) ([]Scoring, error)
	HasLiveCard(ctx context.Context, boutID, competitorID uuid.UUID) (bool, error)
	RecordBoutResult(
		ctx context.Context,
		boutID uuid.UUID,
		scores []Scoring,
		endedAt time.Time,
		advance directelimination.AdvanceFunc,
	) error
	SumLiveScores(ctx context.Context, boutID uuid.UUID) (map[uuid.UUID]int, error)
	GetBoutWeapon(ctx context.Context, boutID uuid.UUID) (*event.EventWeapon, error)
	GetBoutTournamentStatus(ctx context.Context, boutID uuid.UUID) (tournament.TournamentStatus, error)
	// StartOvertime writes nothing once overtime has started, and fails with
	// errs.ErrConflict unless the bout is active and tied.
	StartOvertime(ctx context.Context, boutID, advantageID uuid.UUID, startedAt time.Time) error
}

// errBoutNotActive deliberately does not wrap errs.ErrConflict, which RevokeScoring reads as "already revoked".
var errBoutNotActive = errors.New("bout not active")

// Like errBoutNotActive, these don't wrap errs.ErrConflict.
var (
	errDoubleInOvertime = errors.New("double touch in overtime")
	errBeforeOvertime   = errors.New("touch from before overtime")
)

type ScoringListFilter struct {
	BoutID         *uuid.UUID
	IncludeRevoked bool
	Limit          int
	Offset         int
}

type scoringRepository struct {
	db *gorm.DB
}

func NewScoringRepository(db *gorm.DB) ScoringRepository {
	return &scoringRepository{db: db}
}

// lockActiveBout holds a share lock on the bout so ending it or starting overtime waits for this
// write, fails unless the bout is active, and returns when its overtime started, if it has.
func lockActiveBout(tx *gorm.DB, boutID uuid.UUID) (*time.Time, error) {
	var locked struct {
		Status            bout.BoutStatus
		OvertimeStartedAt *time.Time
	}
	result := tx.Raw("SELECT status, overtime_started_at FROM bouts WHERE id = ? FOR SHARE", boutID).Scan(&locked)
	if result.Error != nil {
		return nil, fmt.Errorf("lock bout %s: %w", boutID, result.Error)
	}
	if result.RowsAffected == 0 {
		return nil, fmt.Errorf("lock bout %s: %w", boutID, errs.ErrNotFound)
	}
	if locked.Status != bout.BoutStatusActive {
		return nil, fmt.Errorf("lock bout %s: %w", boutID, errBoutNotActive)
	}

	return locked.OvertimeStartedAt, nil
}

// lockUnchangedByOvertime is lockActiveBout for a write that changes an existing touch, which
// overtime locks once it has started.
func lockUnchangedByOvertime(tx *gorm.DB, scoring *Scoring) error {
	overtimeStartedAt, err := lockActiveBout(tx, scoring.BoutID)
	if err != nil {
		return err
	}
	if overtimeStartedAt != nil && scoring.CreatedAt.Before(*overtimeStartedAt) {
		return fmt.Errorf("change scoring %d: %w", scoring.ID, errBeforeOvertime)
	}

	return nil
}

func (r *scoringRepository) CreateScoring(ctx context.Context, scoring *Scoring) error {
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if _, err := lockActiveBout(tx, scoring.BoutID); err != nil {
			return err
		}

		return tx.Create(scoring).Error
	})
	if err != nil {
		if errors.Is(err, gorm.ErrForeignKeyViolated) {
			return fmt.Errorf("create scoring: %w",
				errs.Public("created_by, competitor_id and bout_id must reference existing rows", errs.ErrInvalidInput))
		}
		return fmt.Errorf("create scoring: %w", err)
	}

	return nil
}

func (r *scoringRepository) CreateDoubleTouch(ctx context.Context, pair []Scoring) error {
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		overtimeStartedAt, err := lockActiveBout(tx, pair[0].BoutID)
		if err != nil {
			return err
		}
		if overtimeStartedAt != nil {
			return errDoubleInOvertime
		}

		for i := range pair {
			if err := tx.Create(&pair[i]).Error; err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		if errors.Is(err, gorm.ErrForeignKeyViolated) {
			return fmt.Errorf("create double touch: %w",
				errs.Public("created_by and bout_id must reference existing rows", errs.ErrInvalidInput))
		}
		return fmt.Errorf("create double touch: %w", err)
	}

	return nil
}

func (r *scoringRepository) GetScoringByID(ctx context.Context, id int64) (*Scoring, error) {
	var scoring Scoring

	err := r.db.WithContext(ctx).Where("id = ?", id).First(&scoring).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select scoring %d: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select scoring %d: %w", id, err)
	}

	return &scoring, nil
}

func (r *scoringRepository) GetVisibleScoringByID(ctx context.Context, id int64) (*Scoring, error) {
	var scoring Scoring

	err := r.db.WithContext(ctx).
		Scopes(tournamentuser.VisibleTournament(
			ctx, "(SELECT bouts.tournament_id FROM bouts WHERE bouts.id = scorings.bout_id)",
		)).
		Where("id = ?", id).
		First(&scoring).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select scoring %d: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select scoring %d: %w", id, err)
	}

	return &scoring, nil
}

func (r *scoringRepository) ListScoring(ctx context.Context, filter ScoringListFilter) ([]Scoring, int64, error) {
	query := r.db.WithContext(ctx).Model(&Scoring{}).Where("bout_id = ?", filter.BoutID)
	if !filter.IncludeRevoked {
		query = query.Where("revoked_at IS NULL")
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count scoring for match %s: %w", filter.BoutID, err)
	}

	scores := make([]Scoring, 0, filter.Limit)
	err := query.
		Order("created_at DESC, id ASC").
		Limit(filter.Limit).
		Offset(filter.Offset).
		Find(&scores).Error
	if err != nil {
		return nil, 0, fmt.Errorf("select scoring for match %s: %w", filter.BoutID, err)
	}

	return scores, total, nil
}

func (r *scoringRepository) UpdateScoring(ctx context.Context, scoring *Scoring) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockUnchangedByOvertime(tx, scoring); err != nil {
			return fmt.Errorf("update scoring %d: %w", scoring.ID, err)
		}

		result := tx.
			Model(&Scoring{}).
			Where("id = ? AND revoked_at IS NULL", scoring.ID).
			Select("points", "competitor_id").
			Updates(scoring)
		if result.Error != nil {
			if errors.Is(result.Error, gorm.ErrForeignKeyViolated) {
				return fmt.Errorf("update scoring %d: %w",
					scoring.ID, errs.Public("competitor_id must reference an existing row", errs.ErrInvalidInput))
			}
			return fmt.Errorf("update scoring %d: %w", scoring.ID, result.Error)
		}

		if result.RowsAffected == 0 {
			if _, err := NewScoringRepository(tx).GetScoringByID(ctx, scoring.ID); err != nil {
				return err
			}
			return fmt.Errorf("update scoring %d: %w", scoring.ID, errs.ErrConflict)
		}

		return nil
	})
}

// RevokeScoring revokes the row and, for a double touch, its partner in the same statement.
func (r *scoringRepository) RevokeScoring(ctx context.Context, scoring *Scoring) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockUnchangedByOvertime(tx, scoring); err != nil {
			return fmt.Errorf("update scoring %d: %w", scoring.ID, err)
		}

		target := tx.Model(&Scoring{}).Where("revoked_at IS NULL")
		if scoring.PairID != nil {
			target = target.Where("pair_id = ?", scoring.PairID)
		} else {
			target = target.Where("id = ?", scoring.ID)
		}

		result := target.
			Select("revoked_at", "revoked_by").
			Updates(scoring)
		if result.Error != nil {
			if errors.Is(result.Error, gorm.ErrForeignKeyViolated) {
				return fmt.Errorf("update scoring %d: %w",
					scoring.ID, errs.Public("revoked_by must reference an existing row", errs.ErrInvalidInput))
			}
			return fmt.Errorf("update scoring %d: %w", scoring.ID, result.Error)
		}

		if result.RowsAffected == 0 {
			if _, err := NewScoringRepository(tx).GetScoringByID(ctx, scoring.ID); err != nil {
				return err
			}
			return fmt.Errorf("update scoring %d: %w", scoring.ID, errs.ErrConflict)
		}

		return nil
	})
}

func (r *scoringRepository) ListScoringHistory(ctx context.Context, boutID uuid.UUID) ([]Scoring, error) {
	scores := []Scoring{}
	err := r.db.WithContext(ctx).
		Select("id", "kind", "competitor_id", "carded_competitor_id", "pair_id", "points", "created_at", "revoked_at").
		Where("bout_id = ?", boutID).
		Order("created_at DESC NULLS LAST, id DESC").
		Find(&scores).Error
	if err != nil {
		return nil, fmt.Errorf("select scoring history for match %s: %w", boutID, err)
	}

	return scores, nil
}

func (r *scoringRepository) HasLiveCard(ctx context.Context, boutID, competitorID uuid.UUID) (bool, error) {
	var found bool
	err := r.db.WithContext(ctx).Raw(
		`SELECT EXISTS (SELECT 1 FROM scorings WHERE bout_id = ? AND carded_competitor_id = ? AND revoked_at IS NULL)`,
		boutID, competitorID,
	).Scan(&found).Error
	if err != nil {
		return false, fmt.Errorf("check live card in match %s: %w", boutID, err)
	}

	return found, nil
}

// RecordBoutResult ends a bout with no live scores, stores its final scores and runs
// advance, in one transaction. The WHERE is the race guard: a touch or an end that lands first
// makes it match no row, and nothing is written.
func (r *scoringRepository) RecordBoutResult(
	ctx context.Context,
	boutID uuid.UUID,
	scores []Scoring,
	endedAt time.Time,
	advance directelimination.AdvanceFunc,
) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		poolID, err := pool.LockBoutPool(tx, boutID)
		if err != nil {
			return err
		}
		if poolID != nil {
			if err := pool.StartPoolFromBoutTx(tx, *poolID, endedAt); err != nil {
				return err
			}
		}

		tableau := directelimination.NewAdvanceRepository(tx)
		placement, err := tableau.LockBoutTableau(ctx, boutID)
		if err != nil {
			return err
		}

		result := tx.Model(&bout.Bout{}).
			Where("id = ? AND status IN ?", boutID, []bout.BoutStatus{bout.BoutStatusUpcoming, bout.BoutStatusActive}).
			Where("overtime_started_at IS NULL").
			Where("NOT EXISTS (SELECT 1 FROM scorings WHERE scorings.bout_id = bouts.id AND scorings.revoked_at IS NULL)").
			Updates(map[string]any{
				"status":       bout.BoutStatusEnded,
				"started_at":   gorm.Expr("COALESCE(started_at, ?)", endedAt),
				"completed_at": endedAt,
			})
		if result.Error != nil {
			return fmt.Errorf("end bout %s: %w", boutID, result.Error)
		}
		if result.RowsAffected == 0 {
			return fmt.Errorf("end bout %s: %w", boutID, errs.ErrConflict)
		}

		if len(scores) > 0 {
			if err := tx.Create(&scores).Error; err != nil {
				return fmt.Errorf("create result scorings for match %s: %w", boutID, err)
			}
		}

		if err := advance(ctx, tableau, placement, endedAt); err != nil {
			return err
		}
		if poolID != nil {
			return pool.CompletePoolFromBoutsTx(tx, *poolID, endedAt)
		}

		return nil
	})
}

func (r *scoringRepository) StartOvertime(ctx context.Context, boutID, advantageID uuid.UUID, startedAt time.Time) error {
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var lockedBout bout.Bout
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", boutID).First(&lockedBout).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return fmt.Errorf("lock bout %s: %w", boutID, errs.ErrNotFound)
			}
			return fmt.Errorf("lock bout %s: %w", boutID, err)
		}
		if lockedBout.OvertimeStartedAt != nil {
			return nil
		}

		// Summed after the lock, in its own statement: touches hold a share lock on the bout
		// while they write, and a subquery in the UPDATE would read the snapshot from before the lock.
		live, err := sumLiveScores(tx, boutID)
		if err != nil {
			return err
		}
		if lockedBout.Status != bout.BoutStatusActive || live[lockedBout.Competitor1ID] != live[lockedBout.Competitor2ID] {
			return fmt.Errorf("bout %s is not active and tied: %w", boutID, errs.ErrConflict)
		}

		err = tx.Model(&bout.Bout{}).Where("id = ?", boutID).Updates(map[string]any{
			"advantage_competitor_id": advantageID,
			"overtime_started_at":     startedAt,
			"clock_elapsed_ms":        0,
			// NULL so the referee phone's next clock save wins.
			"clock_recorded_at": nil,
		}).Error
		if err != nil {
			return fmt.Errorf("start overtime for bout %s: %w", boutID, err)
		}

		return nil
	})
	if err != nil {
		return fmt.Errorf("start overtime: %w", err)
	}

	return nil
}

func (r *scoringRepository) SumLiveScores(ctx context.Context, boutID uuid.UUID) (map[uuid.UUID]int, error) {
	return sumLiveScores(r.db.WithContext(ctx), boutID)
}

func sumLiveScores(db *gorm.DB, boutID uuid.UUID) (map[uuid.UUID]int, error) {
	var rows []struct {
		CompetitorID uuid.UUID
		Total        int
	}
	err := db.Raw(
		`SELECT competitor_id, SUM(points) AS total FROM scorings WHERE bout_id = ? AND revoked_at IS NULL GROUP BY competitor_id`,
		boutID,
	).Scan(&rows).Error
	if err != nil {
		return nil, fmt.Errorf("sum live scores for bout %s: %w", boutID, err)
	}

	totals := make(map[uuid.UUID]int, len(rows))
	for _, row := range rows {
		totals[row.CompetitorID] = row.Total
	}

	return totals, nil
}

// GetBoutWeapon returns nil for a bout with no event, or an event with no weapon.
func (r *scoringRepository) GetBoutWeapon(ctx context.Context, boutID uuid.UUID) (*event.EventWeapon, error) {
	var rows []struct{ Weapon *event.EventWeapon }
	err := r.db.WithContext(ctx).Raw(
		`SELECT e.weapon FROM bouts b
		 LEFT JOIN pools p ON p.id = b.pool_id
		 LEFT JOIN pool_stages ps ON ps.id = p.pool_stage_id
		 LEFT JOIN direct_eliminations de ON de.id = b.direct_elimination_id
		 LEFT JOIN events e ON e.id = COALESCE(ps.event_id, de.event_id)
		 WHERE b.id = ?`,
		boutID,
	).Scan(&rows).Error
	if err != nil {
		return nil, fmt.Errorf("select weapon for match %s: %w", boutID, err)
	}
	if len(rows) == 0 {
		return nil, fmt.Errorf("select weapon for match %s: %w", boutID, errs.ErrNotFound)
	}

	return rows[0].Weapon, nil
}

func (r *scoringRepository) GetBoutTournamentStatus(ctx context.Context, boutID uuid.UUID) (tournament.TournamentStatus, error) {
	var rows []struct{ Status tournament.TournamentStatus }
	// The status of the tournament the bout belongs to.
	err := r.db.WithContext(ctx).Raw(
		`SELECT t.status FROM bouts b
		 JOIN tournaments t ON t.id = b.tournament_id
		 WHERE b.id = ?`,
		boutID,
	).Scan(&rows).Error
	if err != nil {
		return "", fmt.Errorf("select tournament status for match %s: %w", boutID, err)
	}
	if len(rows) == 0 {
		return "", fmt.Errorf("select tournament status for match %s: %w", boutID, errs.ErrNotFound)
	}

	return rows[0].Status, nil
}
