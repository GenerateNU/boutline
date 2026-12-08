package scoring

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"boutline/internal/cache"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/event"
	"boutline/internal/features/tournament"

	"github.com/google/uuid"
)

// Cache is automatically invalidated on write, but this TTL is an extra guarantee against stale data
const historyCacheTTL = 30 * time.Second

// cachedScoringRepository caches ListScoringHistory, the endpoint a live bout's
// scoreboard polls repeatedly, and invalidates it on every write to that bout.
// Every other method passes straight through to inner.
type cachedScoringRepository struct {
	inner ScoringRepository
	cache cache.Cache
}

func NewCachedScoringRepository(inner ScoringRepository, c cache.Cache) ScoringRepository {
	return &cachedScoringRepository{inner: inner, cache: c}
}

// Cache key for a bout's scoring history
func historyCacheKey(boutID uuid.UUID) string {
	return fmt.Sprintf("scoring:bout:%s:history", boutID)
}

func (r *cachedScoringRepository) ListScoringHistory(ctx context.Context, boutID uuid.UUID) ([]Scoring, error) {
	return cache.Fetch(ctx, r.cache, historyCacheKey(boutID), historyCacheTTL,
		func(ctx context.Context) ([]Scoring, error) {
			return r.inner.ListScoringHistory(ctx, boutID)
		})
}

func (r *cachedScoringRepository) clearHistoryCache(ctx context.Context, boutID uuid.UUID) {
	if _, err := r.cache.Drop(ctx, historyCacheKey(boutID)); err != nil {
		slog.Error("clear scoring history cache", "bout_id", boutID, "err", err)
	}
}

func (r *cachedScoringRepository) CreateScoring(ctx context.Context, scoring *Scoring) error {
	if err := r.inner.CreateScoring(ctx, scoring); err != nil {
		return err
	}

	r.clearHistoryCache(ctx, scoring.BoutID)

	return nil
}

func (r *cachedScoringRepository) CreateDoubleTouch(ctx context.Context, pair []Scoring) error {
	if err := r.inner.CreateDoubleTouch(ctx, pair); err != nil {
		return err
	}

	r.clearHistoryCache(ctx, pair[0].BoutID)

	return nil
}

func (r *cachedScoringRepository) UpdateScoring(ctx context.Context, scoring *Scoring) error {
	if err := r.inner.UpdateScoring(ctx, scoring); err != nil {
		return err
	}

	r.clearHistoryCache(ctx, scoring.BoutID)

	return nil
}

func (r *cachedScoringRepository) RevokeScoring(ctx context.Context, scoring *Scoring) error {
	if err := r.inner.RevokeScoring(ctx, scoring); err != nil {
		return err
	}

	r.clearHistoryCache(ctx, scoring.BoutID)

	return nil
}

func (r *cachedScoringRepository) GetScoringByID(ctx context.Context, id int64) (*Scoring, error) {
	return r.inner.GetScoringByID(ctx, id)
}

func (r *cachedScoringRepository) GetVisibleScoringByID(ctx context.Context, id int64) (*Scoring, error) {
	return r.inner.GetVisibleScoringByID(ctx, id)
}

func (r *cachedScoringRepository) ListScoring(
	ctx context.Context,
	filter ScoringListFilter,
) ([]Scoring, int64, error) {
	return r.inner.ListScoring(ctx, filter)
}

func (r *cachedScoringRepository) HasLiveCard(ctx context.Context, boutID, competitorID uuid.UUID) (bool, error) {
	return r.inner.HasLiveCard(ctx, boutID, competitorID)
}

func (r *cachedScoringRepository) RecordBoutResult(
	ctx context.Context,
	boutID uuid.UUID,
	scores []Scoring,
	endedAt time.Time,
	advance directelimination.AdvanceFunc,
) error {
	if err := r.inner.RecordBoutResult(ctx, boutID, scores, endedAt, advance); err != nil {
		return err
	}

	r.clearHistoryCache(ctx, boutID)

	return nil
}

func (r *cachedScoringRepository) SumLiveScores(ctx context.Context, boutID uuid.UUID) (map[uuid.UUID]int, error) {
	return r.inner.SumLiveScores(ctx, boutID)
}

func (r *cachedScoringRepository) GetBoutWeapon(ctx context.Context, boutID uuid.UUID) (*event.EventWeapon, error) {
	return r.inner.GetBoutWeapon(ctx, boutID)
}

func (r *cachedScoringRepository) GetBoutTournamentStatus(ctx context.Context, boutID uuid.UUID) (tournament.TournamentStatus, error) {
	return r.inner.GetBoutTournamentStatus(ctx, boutID)
}

// The history's overtime entry comes from the bout, not the cached rows, so starting
// overtime leaves the cache alone.
func (r *cachedScoringRepository) StartOvertime(ctx context.Context, boutID, advantageID uuid.UUID, startedAt time.Time) error {
	return r.inner.StartOvertime(ctx, boutID, advantageID, startedAt)
}
