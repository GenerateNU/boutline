package boutcache

import (
	"context"
	"log/slog"

	"boutline/internal/cache"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"gorm.io/gorm"
)

// Invalidator maps a write to the cached reads it changes and drops them.
// A lookup failure is logged and drops nothing: reads are stale for at most TTL.
type Invalidator interface {
	OfBouts(ctx context.Context, ids ...uuid.UUID) Containers
	OfPools(ctx context.Context, ids ...uuid.UUID) Containers
	OfPoolStages(ctx context.Context, ids ...uuid.UUID) Containers
	OfReferee(ctx context.Context, tournamentID, userID uuid.UUID) Containers
	Drop(ctx context.Context, c Containers)
}

type invalidator struct {
	lookup ContainerLookup
	cache  cache.Cache
}

func NewInvalidator(lookup ContainerLookup, c cache.Cache) Invalidator {
	return &invalidator{lookup: lookup, cache: c}
}

func NewRedisInvalidator(db *gorm.DB, client *redis.Client) Invalidator {
	return NewInvalidator(NewContainerLookup(db), cache.NewRedisCache(client))
}

func (i *invalidator) OfBouts(ctx context.Context, ids ...uuid.UUID) Containers {
	found, err := i.lookup.ListBoutContainers(ctx, ids)
	if err != nil {
		slog.Error("look up bout containers", "err", err)
		return Containers{}
	}

	return found
}

func (i *invalidator) OfPools(ctx context.Context, ids ...uuid.UUID) Containers {
	found, err := i.lookup.ListPoolContainers(ctx, ids)
	if err != nil {
		slog.Error("look up pool containers", "err", err)
		return Containers{}
	}

	return found
}

func (i *invalidator) OfPoolStages(ctx context.Context, ids ...uuid.UUID) Containers {
	found, err := i.lookup.ListPoolStageContainers(ctx, ids)
	if err != nil {
		slog.Error("look up pool stage containers", "err", err)
		return Containers{}
	}

	return found
}

func (i *invalidator) OfReferee(ctx context.Context, tournamentID, userID uuid.UUID) Containers {
	found, err := i.lookup.ListRefereeContainers(ctx, tournamentID, userID)
	if err != nil {
		slog.Error("look up referee containers", "tournament_id", tournamentID, "user_id", userID, "err", err)
		return Containers{}
	}

	return found
}

func (i *invalidator) Drop(ctx context.Context, c Containers) {
	keys := make([]string, 0, len(c.PoolIDs)+len(c.PoolStageIDs)+len(c.DirectEliminationIDs))
	for _, id := range c.PoolIDs {
		keys = append(keys, PoolSheetKey(id))
	}
	for _, id := range c.PoolStageIDs {
		keys = append(keys, PoolStageBoutsKey(id))
	}
	for _, id := range c.DirectEliminationIDs {
		keys = append(keys, TableauKey(id))
	}

	if err := i.cache.DropMany(ctx, keys); err != nil {
		slog.Error("drop cache keys", "keys", keys, "err", err)
	}
}
