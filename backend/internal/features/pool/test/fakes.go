package test

import (
	"context"
	"fmt"
	"slices"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/pool"
	"boutline/internal/features/poolstage"
	"boutline/internal/features/tournamentuser"
	tournamentusertest "boutline/internal/features/tournamentuser/test"
	"boutline/internal/session"

	"github.com/google/uuid"
)

var (
	TestTournamentID = uuid.New()
	TestAdminID      = uuid.New()
	TestRefereeID    = uuid.New()
)

// NewTestMemberships seeds an admin and a referee of TestTournamentID.
func NewTestMemberships() *tournamentusertest.FakeAccessLookup {
	return tournamentusertest.NewFakeAccessLookup(
		tournamentuser.TournamentUser{
			UserID: TestAdminID, TournamentID: TestTournamentID, Role: tournamentuser.TournamentUserRoleAdmin,
		},
		tournamentuser.TournamentUser{
			UserID: TestRefereeID, TournamentID: TestTournamentID, Role: tournamentuser.TournamentUserRoleReferee,
		},
	)
}

// Caller picks who a request runs as; the zero value is the tournament admin.
type Caller int

const (
	CallerAdmin Caller = iota
	CallerNone
	CallerStranger
	CallerReferee
)

func (c Caller) Context(ctx context.Context) context.Context {
	switch c {
	case CallerNone:
		return ctx
	case CallerStranger:
		return session.WithUserID(ctx, uuid.New())
	case CallerReferee:
		return session.WithUserID(ctx, TestRefereeID)
	default:
		return session.WithUserID(ctx, TestAdminID)
	}
}

var _ pool.PoolRepository = (*FakePoolRepository)(nil)

type FakePoolRepository struct {
	Pools       map[uuid.UUID]pool.Pool
	Tournaments map[uuid.UUID]uuid.UUID // pool id to the tournament its stage's event belongs to
	OpenBouts   map[uuid.UUID]int64     // pool id to its bouts that have not ended
	Err         error                   // when set, every method fails with it

	Bouts       []pool.PoolBout
	Competitors map[uuid.UUID]pool.PoolEntrant     // competitors that exist, by id
	Stages      map[uuid.UUID]pool.LockedPoolStage // pool stage id to what create reads under its lock
}

func NewFakePoolRepository(seed ...pool.Pool) *FakePoolRepository {
	pools := make(map[uuid.UUID]pool.Pool, len(seed))
	tournaments := make(map[uuid.UUID]uuid.UUID, len(seed))
	for _, seeded := range seed {
		pools[seeded.ID] = seeded
		tournaments[seeded.ID] = TestTournamentID
	}

	return &FakePoolRepository{
		Pools:       pools,
		Tournaments: tournaments,
		OpenBouts:   map[uuid.UUID]int64{},

		Competitors: map[uuid.UUID]pool.PoolEntrant{},
		Stages:      map[uuid.UUID]pool.LockedPoolStage{},
	}
}

func (f *FakePoolRepository) CreatePoolsWithBouts(_ context.Context, lineups []pool.PoolLineup) error {
	if f.Err != nil {
		return f.Err
	}

	// The unique number and referee foreign key are the database's to enforce; the
	// real-database test covers them.
	now := time.Now()
	for i := range lineups {
		lineup := &lineups[i]
		lineup.Pool.ID = uuid.New()
		lineup.Pool.CreatedAt = now
		lineup.Pool.UpdatedAt = now
		f.Pools[lineup.Pool.ID] = lineup.Pool

		for j := range lineup.Bouts {
			lineup.Bouts[j].ID = uuid.New()
			lineup.Bouts[j].PoolID = lineup.Pool.ID
			lineup.Bouts[j].CreatedAt = now
			lineup.Bouts[j].UpdatedAt = now
			f.Bouts = append(f.Bouts, lineup.Bouts[j])
		}
		// New bouts are upcoming, so the pool can't be ended until they finish.
		f.OpenBouts[lineup.Pool.ID] = int64(len(lineup.Bouts))
	}

	return nil
}

// The fake has no concurrency to guard against, so fn runs on the fake itself.
func (f *FakePoolRepository) WithLockedPoolStage(
	_ context.Context,
	poolStageID uuid.UUID,
	fn func(repo pool.PoolRepository, stage pool.LockedPoolStage) error,
) error {
	if f.Err != nil {
		return f.Err
	}

	stage, ok := f.Stages[poolStageID]
	if !ok {
		return fmt.Errorf("lock pool stage %s: %w", poolStageID, errs.ErrNotFound)
	}

	return fn(f, stage)
}

func (f *FakePoolRepository) ListPoolEntrants(
	_ context.Context,
	poolStageID uuid.UUID,
	competitorIDs []uuid.UUID,
	exceptPoolID uuid.UUID,
) ([]pool.PoolEntrant, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	var entrants []pool.PoolEntrant
	for _, id := range competitorIDs {
		if entrant, ok := f.Competitors[id]; ok {
			entrant.Seated = f.seated(poolStageID, id, exceptPoolID)
			entrants = append(entrants, entrant)
		}
	}

	return entrants, nil
}

func (f *FakePoolRepository) seated(poolStageID, competitorID, exceptPoolID uuid.UUID) bool {
	for _, bout := range f.Bouts {
		inBout := bout.Competitor1ID == competitorID || bout.Competitor2ID == competitorID
		if inBout && bout.PoolID != exceptPoolID && f.Pools[bout.PoolID].PoolStageID == poolStageID {
			return true
		}
	}

	return false
}

// numberTaken mirrors the unique index on (pool_stage_id, number); except is the
// pool being updated, which may keep its own number.
func (f *FakePoolRepository) numberTaken(poolStageID uuid.UUID, number int, except uuid.UUID) bool {
	for id, existing := range f.Pools {
		if id != except && existing.PoolStageID == poolStageID && existing.Number == number {
			return true
		}
	}

	return false
}

func errDuplicateNumber() error {
	return errs.Public("a pool with this number already exists in the pool stage", errs.ErrDuplicate)
}

func (f *FakePoolRepository) GetPoolByID(_ context.Context, id uuid.UUID) (*pool.Pool, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	found, ok := f.Pools[id]
	if !ok {
		return nil, fmt.Errorf("select pool %s: %w", id, errs.ErrNotFound)
	}

	return &found, nil
}

func (f *FakePoolRepository) GetVisiblePoolByID(ctx context.Context, id uuid.UUID) (*pool.Pool, error) {
	return f.GetPoolByID(ctx, id)
}

func (f *FakePoolRepository) GetPoolTournamentID(_ context.Context, id uuid.UUID) (uuid.UUID, error) {
	if f.Err != nil {
		return uuid.Nil, f.Err
	}

	tournamentID, ok := f.Tournaments[id]
	if !ok {
		return uuid.Nil, fmt.Errorf("select pool %s tournament: %w", id, errs.ErrNotFound)
	}

	return tournamentID, nil
}

func (f *FakePoolRepository) ListPools(
	_ context.Context,
	filter pool.PoolListFilter,
) ([]pool.Pool, int64, error) {
	if f.Err != nil {
		return nil, 0, f.Err
	}

	matched := make([]pool.Pool, 0, len(f.Pools))
	for _, candidate := range f.Pools {
		if filter.PoolStageID != nil && candidate.PoolStageID != *filter.PoolStageID {
			continue
		}
		matched = append(matched, candidate)
	}

	slices.SortFunc(matched, func(a, b pool.Pool) int {
		return b.CreatedAt.Compare(a.CreatedAt)
	})

	total := int64(len(matched))
	if filter.Offset >= len(matched) {
		return []pool.Pool{}, total, nil
	}

	matched = matched[filter.Offset:]
	if filter.Limit < len(matched) {
		matched = matched[:filter.Limit]
	}

	return matched, total, nil
}

func (f *FakePoolRepository) UpdatePoolByID(_ context.Context, id uuid.UUID, update pool.PoolUpdate) error {
	if f.Err != nil {
		return f.Err
	}

	stored, ok := f.Pools[id]
	if !ok {
		return fmt.Errorf("select pool %s: %w", id, errs.ErrNotFound)
	}

	if update.Number != nil && f.numberTaken(stored.PoolStageID, *update.Number, id) {
		return fmt.Errorf("update pool: %w", errDuplicateNumber())
	}

	if update.RefereeID != nil {
		stored.RefereeID = update.RefereeID
		if *update.RefereeID == uuid.Nil {
			stored.RefereeID = nil
		}
	}
	if update.Number != nil {
		stored.Number = *update.Number
	}
	if update.Strip != nil {
		stored.Strip = update.Strip
	}
	if update.StartTime != nil {
		stored.StartTime = update.StartTime
	}
	stored.UpdatedAt = time.Now()
	f.Pools[id] = stored

	return nil
}

func (f *FakePoolRepository) GetPoolBoutSummary(_ context.Context, poolID uuid.UUID) (pool.PoolBoutSummary, error) {
	if f.Err != nil {
		return pool.PoolBoutSummary{}, f.Err
	}

	var summary pool.PoolBoutSummary
	ruleSets := map[[2]int]bool{}
	for _, bout := range f.Bouts {
		if bout.PoolID != poolID {
			continue
		}
		summary.Total++
		if bout.Status != "upcoming" {
			summary.Started++
		}
		ruleSets[[2]int{bout.PointsToWin, bout.TimeLimitSeconds}] = true
		summary.PointsToWin = max(summary.PointsToWin, bout.PointsToWin)
		summary.TimeLimitSeconds = max(summary.TimeLimitSeconds, bout.TimeLimitSeconds)
	}
	summary.RuleSets = int64(len(ruleSets))

	return summary, nil
}

// ReplacePoolBouts swaps the pool's bouts. The started guards are the database's to
// enforce under concurrency, and re-seat checks them first, so the fake trusts it.
func (f *FakePoolRepository) ReplacePoolBouts(
	ctx context.Context,
	id uuid.UUID,
	update pool.PoolUpdate,
	bouts []pool.PoolBout,
) error {
	if err := f.UpdatePoolByID(ctx, id, update); err != nil {
		return err
	}

	kept := make([]pool.PoolBout, 0, len(f.Bouts)+len(bouts))
	for _, bout := range f.Bouts {
		if bout.PoolID != id {
			kept = append(kept, bout)
		}
	}
	now := time.Now()
	for i := range bouts {
		bouts[i].ID = uuid.New()
		bouts[i].PoolID = id
		bouts[i].CreatedAt = now
		bouts[i].UpdatedAt = now
		kept = append(kept, bouts[i])
	}
	f.Bouts = kept

	return nil
}

func (f *FakePoolRepository) StartPoolByID(_ context.Context, id uuid.UUID, startedAt time.Time) error {
	return f.stamp(id, func(p *pool.Pool) bool {
		if p.StartedAt != nil {
			return false
		}
		p.StartedAt = &startedAt

		return true
	})
}

func (f *FakePoolRepository) EndPoolByID(_ context.Context, id uuid.UUID, completedAt time.Time) error {
	return f.stamp(id, func(p *pool.Pool) bool {
		if p.StartedAt == nil || p.CompletedAt != nil {
			return false
		}
		p.CompletedAt = &completedAt

		return true
	})
}

func (f *FakePoolRepository) stamp(id uuid.UUID, apply func(*pool.Pool) bool) error {
	if f.Err != nil {
		return f.Err
	}

	stored, ok := f.Pools[id]
	if !ok {
		return fmt.Errorf("select pool %s: %w", id, errs.ErrNotFound)
	}
	if !apply(&stored) {
		return fmt.Errorf("update pool %s: %w", id, errs.ErrConflict)
	}

	stored.UpdatedAt = time.Now()
	f.Pools[id] = stored

	return nil
}

func (f *FakePoolRepository) CountOpenPoolBouts(_ context.Context, id uuid.UUID) (int64, error) {
	if f.Err != nil {
		return 0, f.Err
	}

	return f.OpenBouts[id], nil
}

func (f *FakePoolRepository) DeletePoolByID(_ context.Context, id uuid.UUID) error {
	if f.Err != nil {
		return f.Err
	}

	p, ok := f.Pools[id]
	if !ok {
		return fmt.Errorf("delete pool %s: %w", id, errs.ErrNotFound)
	}
	if p.StartedAt != nil {
		return fmt.Errorf("delete pool %s: %w", id,
			errs.Public("a started pool cannot be deleted", errs.ErrConflict))
	}

	delete(f.Pools, id)
	delete(f.Tournaments, id)
	f.Bouts = slices.DeleteFunc(f.Bouts, func(b pool.PoolBout) bool { return b.PoolID == id })

	return nil
}

var _ pool.PoolStageLookup = (*FakePoolStageLookup)(nil)

type FakePoolStageLookup struct {
	PoolStages map[uuid.UUID]poolstage.PoolStage
	Err        error
}

func NewFakePoolStageLookup(seed ...poolstage.PoolStage) *FakePoolStageLookup {
	poolStages := make(map[uuid.UUID]poolstage.PoolStage, len(seed))
	for _, seeded := range seed {
		poolStages[seeded.ID] = seeded
	}

	return &FakePoolStageLookup{PoolStages: poolStages}
}

func (f *FakePoolStageLookup) GetPoolStageByID(_ context.Context, id uuid.UUID) (*poolstage.PoolStage, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	found, ok := f.PoolStages[id]
	if !ok {
		return nil, fmt.Errorf("select pool stage %s: %w", id, errs.ErrNotFound)
	}

	return &found, nil
}

func (f *FakePoolStageLookup) GetPoolStageTournamentID(_ context.Context, id uuid.UUID) (uuid.UUID, error) {
	if f.Err != nil {
		return uuid.Nil, f.Err
	}

	if _, ok := f.PoolStages[id]; !ok {
		return uuid.Nil, fmt.Errorf("select pool stage %s tournament: %w", id, errs.ErrNotFound)
	}

	return TestTournamentID, nil
}
