package bout

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/pool"
	"boutline/internal/features/poolstage"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type BoutRepository interface {
	CreateBout(ctx context.Context, bout *Bout) error
	GetBoutByID(ctx context.Context, id uuid.UUID) (*Bout, error)
	GetVisibleBoutByID(ctx context.Context, id uuid.UUID) (*Bout, error)
	ListBouts(ctx context.Context, filter BoutListFilter) ([]Bout, int64, error)
	UpdateBoutByID(ctx context.Context, id uuid.UUID, update BoutUpdate) error
	ClaimBoutByID(ctx context.Context, id, refereeID uuid.UUID) error
	StartBoutByID(ctx context.Context, id uuid.UUID, startedAt time.Time) error
	EndBoutByID(ctx context.Context, id uuid.UUID, completedAt time.Time, advance directelimination.AdvanceFunc) error
	SaveBoutClockByID(ctx context.Context, id uuid.UUID, clock BoutClock) error
	SetRefereeModeByID(ctx context.Context, id uuid.UUID, mode RefereeMode) error
	DeleteBoutByID(ctx context.Context, id uuid.UUID) error
	ListCompetitorBouts(ctx context.Context, competitorID uuid.UUID) ([]CompetitorBoutRow, error)
	MoveReferee(ctx context.Context, tournamentID, refereeID uuid.UUID, from *RefereePlace, to RefereePlace) error
}

// RefereePlace is a pool, or one bout of it, that a referee is assigned to. A tableau
// bout has no pool, so its PoolID is uuid.Nil.
type RefereePlace struct {
	PoolID uuid.UUID
	BoutID *uuid.UUID
}

// boutScoreRow is one fencer's unrevoked touches in one bout.
type boutScoreRow struct {
	BoutID       uuid.UUID `gorm:"column:bout_id"`
	CompetitorID uuid.UUID `gorm:"column:competitor_id"`
	Points       int       `gorm:"column:points"`
}

// CompetitorBoutRow is one pool or tableau bout seen from one competitor. Score and
// OpponentScore are summed from unrevoked scorings after the bouts are selected.
type CompetitorBoutRow struct {
	ID                uuid.UUID  `gorm:"column:id"`
	Status            BoutStatus `gorm:"column:status"`
	PoolID            *uuid.UUID `gorm:"column:pool_id"`
	PoolNumber        *int       `gorm:"column:pool_number"`
	RoundSize         *int       `gorm:"column:round_size"`
	Slot              *int       `gorm:"column:slot"`
	Location          *string    `gorm:"column:location"`
	OpponentID        uuid.UUID  `gorm:"column:opponent_id"`
	OpponentFirstName string     `gorm:"column:opponent_first_name"`
	OpponentLastName  string     `gorm:"column:opponent_last_name"`
	Score             int        `gorm:"-"`
	OpponentScore     int        `gorm:"-"`
}

type BoutUpdate struct {
	Location         *string
	StartTime        *time.Time
	RefereeID        *uuid.UUID
	TimeLimitSeconds *int
	PointsToWin      *int
	GroupNumber      *int
	Competitor1ID    *uuid.UUID
	Competitor2ID    *uuid.UUID
}

func (e BoutUpdate) columns() map[string]any {
	columns := make(map[string]any, 8)

	if e.Location != nil {
		columns["location"] = *e.Location
	}
	if e.StartTime != nil {
		columns["start_time"] = *e.StartTime
	}
	if e.RefereeID != nil {
		columns["referee_id"] = utils.NullableUUID(*e.RefereeID)
	}
	if e.TimeLimitSeconds != nil {
		columns["time_limit_seconds"] = *e.TimeLimitSeconds
	}
	if e.PointsToWin != nil {
		columns["points_to_win"] = *e.PointsToWin
	}
	if e.GroupNumber != nil {
		columns["group_number"] = *e.GroupNumber
	}
	if e.Competitor1ID != nil {
		columns["competitor_1_id"] = *e.Competitor1ID
	}
	if e.Competitor2ID != nil {
		columns["competitor_2_id"] = *e.Competitor2ID
	}

	return columns
}

type BoutClock struct {
	ElapsedMs  int64
	RecordedAt time.Time
}

type BoutListFilter struct {
	IDs          []uuid.UUID
	TournamentID *uuid.UUID
	PoolID       *uuid.UUID
	Status       BoutStatus
	Limit        int
	Offset       int
}

type boutRepository struct {
	db *gorm.DB
}

func NewBoutRepository(db *gorm.DB) BoutRepository {
	return &boutRepository{db: db}
}

func (r *boutRepository) CreateBout(ctx context.Context, bout *Bout) error {
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// Pool bouts copy their pool (§11.1). Stopgap until pool create (§11.2)
		// makes them.
		if bout.PoolID != nil {
			if err := fillBoutFromPool(tx, bout); err != nil {
				return err
			}
		}

		return tx.Create(bout).Error
	})
	if err != nil {
		return translateBoutWriteError("create bout", err)
	}

	return nil
}

// fillBoutFromPool copies the pool's referee, strip and number onto the bout and gives it the pool's next slot.
func fillBoutFromPool(tx *gorm.DB, bout *Bout) error {
	poolID := *bout.PoolID

	// Serializes with pool edits and other pool-bout creates.
	if err := pool.LockPoolStage(tx, poolID); err != nil {
		return err
	}

	// Copy the pool's referee, strip and number onto the bout.
	var p pool.Pool
	err := tx.Select("referee_id", "number", "strip").Take(&p, "id = ?", poolID).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return errs.Public("pool_id does not reference an existing pool", errs.ErrInvalidInput)
	}
	if err != nil {
		return fmt.Errorf("select pool %s: %w", poolID, err)
	}
	bout.RefereeID = p.RefereeID
	bout.GroupNumber = p.Number
	bout.Location = p.Strip

	// Append the bout to the end of the pool's bout order: slot is what
	// orders a pool's bouts, since bouts made together share a created_at. The
	// lock keeps MAX + 1 unique; the unique index is a backstop.
	var slot int
	err = tx.Table("bouts").Where("pool_id = ?", poolID).Select("COALESCE(MAX(slot), 0) + 1").Scan(&slot).Error
	if err != nil {
		return fmt.Errorf("next slot in pool %s: %w", poolID, err)
	}
	bout.Slot = &slot

	return nil
}

func (r *boutRepository) GetBoutByID(ctx context.Context, id uuid.UUID) (*Bout, error) {
	var bout Bout

	err := r.db.WithContext(ctx).Where("id = ?", id).First(&bout).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select bout %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select bout %s: %w", id, err)
	}

	return &bout, nil
}

func (r *boutRepository) GetVisibleBoutByID(ctx context.Context, id uuid.UUID) (*Bout, error) {
	var bout Bout

	err := r.db.WithContext(ctx).
		Scopes(tournamentuser.VisibleTournament(ctx, "bouts.tournament_id")).
		Where("id = ?", id).
		First(&bout).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select bout %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select bout %s: %w", id, err)
	}

	return &bout, nil
}

func (r *boutRepository) ListBouts(ctx context.Context, filter BoutListFilter) ([]Bout, int64, error) {
	query := r.db.WithContext(ctx).Model(&Bout{}).Scopes(tournamentuser.VisibleTournament(ctx, "bouts.tournament_id"))
	if filter.TournamentID != nil {
		query = query.Where("tournament_id = ?", *filter.TournamentID)
	}
	if filter.PoolID != nil {
		query = query.Where("pool_id = ?", *filter.PoolID)
	}
	if len(filter.IDs) > 0 {
		query = query.Where("id IN ?", filter.IDs)
	}
	if filter.Status != "" {
		query = query.Where("status = ?", filter.Status)
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count bouts: %w", err)
	}

	bouts := make([]Bout, 0, filter.Limit)
	err := query.
		Order("created_at DESC").
		Limit(filter.Limit).
		Offset(filter.Offset).
		Find(&bouts).Error
	if err != nil {
		return nil, 0, fmt.Errorf("select bouts: %w", err)
	}

	return bouts, total, nil
}

func (r *boutRepository) UpdateBoutByID(ctx context.Context, id uuid.UUID, update BoutUpdate) error {
	return r.updateByID(ctx, id, update.columns(), BoutEditableStatuses())
}

func (r *boutRepository) StartBoutByID(ctx context.Context, id uuid.UUID, startedAt time.Time) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		poolID, err := pool.LockBoutPool(tx, id)
		if err != nil {
			return err
		}
		// Before the bout update: bout-then-pool order would deadlock with pool deletion.
		if poolID != nil {
			if err := pool.StartPoolFromBoutTx(tx, *poolID, startedAt); err != nil {
				return err
			}
		}

		columns := map[string]any{"status": BoutStatusActive, "started_at": startedAt}
		return (&boutRepository{db: tx}).updateByID(ctx, id, columns, []BoutStatus{BoutStatusUpcoming})
	})
}

func (r *boutRepository) EndBoutByID(
	ctx context.Context,
	id uuid.UUID,
	completedAt time.Time,
	advance directelimination.AdvanceFunc,
) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		poolID, err := pool.LockBoutPool(tx, id)
		if err != nil {
			return err
		}

		tableau := directelimination.NewAdvanceRepository(tx)
		placement, err := tableau.LockBoutTableau(ctx, id)
		if err != nil {
			return err
		}

		columns := map[string]any{"status": BoutStatusEnded, "completed_at": completedAt}
		if err := (&boutRepository{db: tx}).updateByID(ctx, id, columns, []BoutStatus{BoutStatusActive}); err != nil {
			return err
		}

		if err := advance(ctx, tableau, placement, completedAt); err != nil {
			return err
		}
		if poolID != nil {
			return pool.CompletePoolFromBoutsTx(tx, *poolID, completedAt)
		}

		return nil
	})
}

func (r *boutRepository) updateByID(
	ctx context.Context,
	id uuid.UUID,
	columns map[string]any,
	allowedStatuses []BoutStatus,
) error {
	query := r.db.WithContext(ctx).Model(&Bout{}).Where("id = ?", id)
	if len(allowedStatuses) > 0 {
		query = query.Where("status IN ?", allowedStatuses)
	}

	result := query.Updates(columns)
	if result.Error != nil {
		return translateBoutWriteError(fmt.Sprintf("update bout %s", id), result.Error)
	}

	if result.RowsAffected == 0 {
		if _, err := r.GetBoutByID(ctx, id); err != nil {
			return err
		}
		return fmt.Errorf("update bout %s: %w", id, errs.ErrConflict)
	}

	return nil
}

// The conditional WHERE is the race guard: of two referees claiming at once, only one matches.
func (r *boutRepository) ClaimBoutByID(ctx context.Context, id, refereeID uuid.UUID) error {
	result := r.db.WithContext(ctx).Model(&Bout{}).
		Where("id = ?", id).
		Where("status IN ?", BoutEditableStatuses()).
		Where("referee_id IS NULL OR referee_id = ?", refereeID).
		Update("referee_id", refereeID)
	if result.Error != nil {
		return translateBoutWriteError(fmt.Sprintf("claim bout %s", id), result.Error)
	}

	if result.RowsAffected == 0 {
		if _, err := r.GetBoutByID(ctx, id); err != nil {
			return err
		}
		return fmt.Errorf("claim bout %s: %w", id, errs.ErrConflict)
	}

	return nil
}

// errPoolStageConfirmed doesn't wrap errs.ErrConflict, which DeleteBoutByID reads as "active".
var errPoolStageConfirmed = errors.New("pool stage confirmed")

// The mode is chosen once: the WHERE only matches a bout with no mode or the same one,
// so a repeated request succeeds and a second, different choice matches no row.
func (r *boutRepository) SetRefereeModeByID(ctx context.Context, id uuid.UUID, mode RefereeMode) error {
	result := r.db.WithContext(ctx).Model(&Bout{}).
		Where("id = ? AND status IN ?", id, BoutRefereeModeStatuses()).
		Where("referee_mode IS NULL OR referee_mode = ?", mode).
		Update("referee_mode", mode)
	if result.Error != nil {
		return translateBoutWriteError(fmt.Sprintf("set referee mode %s", id), result.Error)
	}

	if result.RowsAffected == 0 {
		if _, err := r.GetBoutByID(ctx, id); err != nil {
			return err
		}
		return fmt.Errorf("set referee mode %s: %w", id, errs.ErrConflict)
	}

	return nil
}

// The recorded_at guard lets the latest reading win, so a referee can wind the clock
// back while a delayed or repeated older save still can't overwrite a newer one. A
// stale save on an active bout matches no row and is not an error.
func (r *boutRepository) SaveBoutClockByID(ctx context.Context, id uuid.UUID, clock BoutClock) error {
	result := r.db.WithContext(ctx).Model(&Bout{}).
		Where("id = ?", id).
		Where("status = ?", BoutStatusActive).
		Where("clock_recorded_at IS NULL OR clock_recorded_at < ?", clock.RecordedAt).
		Updates(map[string]any{"clock_elapsed_ms": clock.ElapsedMs, "clock_recorded_at": clock.RecordedAt})
	if result.Error != nil {
		return translateBoutWriteError(fmt.Sprintf("save bout clock %s", id), result.Error)
	}

	if result.RowsAffected == 0 {
		stored, err := r.GetBoutByID(ctx, id)
		if err != nil {
			return err
		}
		if stored.Status != BoutStatusActive {
			return fmt.Errorf("save bout clock %s: %w", id, errs.ErrConflict)
		}
	}

	return nil
}

func (r *boutRepository) DeleteBoutByID(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// Waits out a pool stage confirm, which holds this row for update.
		var stage struct {
			Status poolstage.PoolStageStatus
		}
		err := tx.Raw(`SELECT s.status FROM pool_stages s JOIN pools p ON p.pool_stage_id = s.id
			JOIN bouts b ON b.pool_id = p.id WHERE b.id = ? FOR SHARE OF s`, id).Scan(&stage).Error
		if err != nil {
			return fmt.Errorf("lock pool stage of bout %s: %w", id, err)
		}
		if stage.Status == poolstage.PoolStageStatusEnded {
			return fmt.Errorf("delete bout %s: %w", id, errPoolStageConfirmed)
		}

		result := tx.Where("id = ? AND status IN ?", id, BoutDeletableStatuses()).Delete(&Bout{})
		if result.Error != nil {
			return fmt.Errorf("delete bout %s: %w", id, result.Error)
		}

		if result.RowsAffected == 0 {
			if _, err := NewBoutRepository(tx).GetBoutByID(ctx, id); err != nil {
				return err
			}
			return fmt.Errorf("delete bout %s: %w", id, errs.ErrConflict)
		}

		return nil
	})
}

func translateBoutWriteError(op string, err error) error {
	if errors.Is(err, gorm.ErrForeignKeyViolated) {
		return fmt.Errorf("%s: %w", op,
			errs.Public("tournament_id, referee_id, pool_id, or a competitor id does not reference an existing record", errs.ErrInvalidInput))
	}
	if errors.Is(err, gorm.ErrCheckConstraintViolated) {
		return fmt.Errorf("%s: %w", op,
			errs.Public("bout fields violate a constraint", errs.ErrInvalidInput))
	}

	return fmt.Errorf("%s: %w", op, err)
}

// ListCompetitorBouts orders pool bouts first, by pool and slot, then tableau bouts
// from the first round to the final.
func (r *boutRepository) ListCompetitorBouts(ctx context.Context, competitorID uuid.UUID) ([]CompetitorBoutRow, error) {
	db := r.db.WithContext(ctx)

	var found int64
	if err := db.Table("competitors").
		Scopes(tournamentuser.VisibleTournament(ctx, "competitors.tournament_id")).
		Where("id = ?", competitorID).Limit(1).Count(&found).Error; err != nil {
		return nil, fmt.Errorf("check competitor %s: %w", competitorID, err)
	}
	if found == 0 {
		return nil, fmt.Errorf("select competitor %s: %w", competitorID, errs.ErrNotFound)
	}

	rows := []CompetitorBoutRow{}
	err := db.Table("bouts AS b").
		Scopes(tournamentuser.VisibleTournament(ctx, "b.tournament_id")).
		Select(`b.id, b.status, b.pool_id, p.number AS pool_number, b.round_size, b.slot, b.location,
			o.id AS opponent_id, o.first_name AS opponent_first_name, o.last_name AS opponent_last_name`).
		Joins("JOIN competitors o ON o.id IN (b.competitor_1_id, b.competitor_2_id) AND o.id <> ?", competitorID).
		Joins("LEFT JOIN pools p ON p.id = b.pool_id").
		Where("? IN (b.competitor_1_id, b.competitor_2_id)", competitorID).
		Where("b.pool_id IS NOT NULL OR b.direct_elimination_id IS NOT NULL").
		Order("b.pool_id IS NULL, p.number, b.round_size DESC, b.slot").
		Scan(&rows).Error
	if err != nil {
		return nil, fmt.Errorf("select bouts for competitor %s: %w", competitorID, err)
	}
	if len(rows) == 0 {
		return rows, nil
	}

	boutIDs := make([]uuid.UUID, len(rows))
	for i, row := range rows {
		boutIDs[i] = row.ID
	}
	var sums []boutScoreRow
	err = db.Table("scorings").
		Select("bout_id, competitor_id, SUM(points) AS points").
		Where("bout_id IN ? AND revoked_at IS NULL", boutIDs).
		Group("bout_id, competitor_id").
		Scan(&sums).Error
	if err != nil {
		return nil, fmt.Errorf("sum scores for competitor %s: %w", competitorID, err)
	}

	for i := range rows {
		for _, sum := range sums {
			if sum.BoutID != rows[i].ID {
				continue
			}
			if sum.CompetitorID == competitorID {
				rows[i].Score = sum.Points
			} else {
				rows[i].OpponentScore = sum.Points
			}
		}
	}

	return rows, nil
}

// MoveReferee clears the referee off from, if they still hold it, then assigns them
// to, in one transaction: a failure changes nothing, and a retry lands the same way
// because the clear only touches what is still theirs.
func (r *boutRepository) MoveReferee(
	ctx context.Context, tournamentID, refereeID uuid.UUID, from *RefereePlace, to RefereePlace,
) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if from != nil {
			if err := clearHeldPlace(tx, tournamentID, refereeID, *from); err != nil {
				return err
			}
		}
		return assignPlace(tx, refereeID, to)
	})
}

// A bout is scoped by its tournament rather than its pool, so a tableau bout can be cleared
// and a bout of another tournament can't.
func clearHeldPlace(tx *gorm.DB, tournamentID, refereeID uuid.UUID, place RefereePlace) error {
	if place.BoutID != nil {
		err := tx.Model(&Bout{}).
			Where("id = ? AND tournament_id = ? AND referee_id = ? AND status IN ?",
				*place.BoutID, tournamentID, refereeID, BoutEditableStatuses()).
			Update("referee_id", nil).Error
		if err != nil {
			return fmt.Errorf("clear referee of bout %s: %w", *place.BoutID, err)
		}
		return nil
	}

	// Locked in the pool update's order (stage, then pool) so a concurrent pool edit
	// waits rather than deadlocks, and can't reassign the pool between check and clear.
	if err := pool.LockPoolStage(tx, place.PoolID); err != nil {
		return err
	}
	var held int64
	err := tx.Model(&pool.Pool{}).Where("id = ? AND referee_id = ?", place.PoolID, refereeID).Count(&held).Error
	if err != nil {
		return fmt.Errorf("select referee of pool %s: %w", place.PoolID, err)
	}
	if held == 0 {
		return nil
	}
	return pool.UpdatePoolTx(tx, place.PoolID, pool.PoolUpdate{RefereeID: &uuid.Nil})
}

func assignPlace(tx *gorm.DB, refereeID uuid.UUID, place RefereePlace) error {
	if place.BoutID == nil {
		return pool.UpdatePoolTx(tx, place.PoolID, pool.PoolUpdate{RefereeID: &refereeID})
	}

	result := tx.Model(&Bout{}).
		Where("id = ? AND pool_id = ? AND status IN ?", *place.BoutID, place.PoolID, BoutEditableStatuses()).
		Update("referee_id", refereeID)
	if result.Error != nil {
		return translateBoutWriteError(fmt.Sprintf("assign referee to bout %s", *place.BoutID), result.Error)
	}
	if result.RowsAffected == 0 {
		return fmt.Errorf("assign referee to bout %s: %w", *place.BoutID, errs.ErrConflict)
	}
	return nil
}
