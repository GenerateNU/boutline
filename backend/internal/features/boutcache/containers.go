package boutcache

import "github.com/google/uuid"

// Containers are the cached reads a write can change.
type Containers struct {
	PoolIDs              []uuid.UUID
	PoolStageIDs         []uuid.UUID
	DirectEliminationIDs []uuid.UUID
}

func (c Containers) Merge(o Containers) Containers {
	return Containers{
		PoolIDs:              mergeIDs(c.PoolIDs, o.PoolIDs),
		PoolStageIDs:         mergeIDs(c.PoolStageIDs, o.PoolStageIDs),
		DirectEliminationIDs: mergeIDs(c.DirectEliminationIDs, o.DirectEliminationIDs),
	}
}

func mergeIDs(a, b []uuid.UUID) []uuid.UUID {
	seen := make(map[uuid.UUID]struct{}, len(a)+len(b))
	var merged []uuid.UUID

	for _, id := range append(append([]uuid.UUID{}, a...), b...) {
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		merged = append(merged, id)
	}

	return merged
}
