package test

import (
	"context"

	"boutline/internal/features/boutcache"

	"github.com/google/uuid"
)

var _ boutcache.ContainerLookup = (*FakeContainerLookup)(nil)

// FakeContainerLookup merges the containers configured for each requested id;
// Err fails every call.
type FakeContainerLookup struct {
	Bouts      map[uuid.UUID]boutcache.Containers
	Pools      map[uuid.UUID]boutcache.Containers
	PoolStages map[uuid.UUID]boutcache.Containers
	Referees   map[uuid.UUID]boutcache.Containers // keyed by user id
	Err        error
}

func merged(byID map[uuid.UUID]boutcache.Containers, ids []uuid.UUID) boutcache.Containers {
	var out boutcache.Containers
	for _, id := range ids {
		out = out.Merge(byID[id])
	}

	return out
}

func (f *FakeContainerLookup) ListBoutContainers(_ context.Context, ids []uuid.UUID) (boutcache.Containers, error) {
	if f.Err != nil {
		return boutcache.Containers{}, f.Err
	}

	return merged(f.Bouts, ids), nil
}

func (f *FakeContainerLookup) ListPoolContainers(_ context.Context, ids []uuid.UUID) (boutcache.Containers, error) {
	if f.Err != nil {
		return boutcache.Containers{}, f.Err
	}

	return merged(f.Pools, ids), nil
}

func (f *FakeContainerLookup) ListPoolStageContainers(_ context.Context, ids []uuid.UUID) (boutcache.Containers, error) {
	if f.Err != nil {
		return boutcache.Containers{}, f.Err
	}

	return merged(f.PoolStages, ids), nil
}

func (f *FakeContainerLookup) ListRefereeContainers(_ context.Context, _, userID uuid.UUID) (boutcache.Containers, error) {
	if f.Err != nil {
		return boutcache.Containers{}, f.Err
	}

	return f.Referees[userID], nil
}
