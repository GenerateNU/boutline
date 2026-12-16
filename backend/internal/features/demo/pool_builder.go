package demo

import (
	"fmt"
	"math/rand/v2"
	"time"

	"boutline/internal/features/bout"
	"boutline/internal/features/competitor"
	"boutline/internal/features/pool"
	"boutline/internal/features/poolstage"

	"github.com/google/uuid"
)

const (
	poolMaxFencers = 6
	// 24 fencers make four pools of six, each fencing 15 bouts.
	poolCount     = 4
	boutsPerPool  = 15
	poolBoutTotal = poolCount * boutsPerPool
)

// buildPools seeds the checked-in fencers into pools the way a pool proposal does and
// lays out their bouts, pool by pool in slot order, all upcoming and unassigned.
func buildPools(
	stage poolstage.PoolStage,
	tournamentID uuid.UUID,
	competitors []competitor.Competitor,
	rng *rand.Rand,
) ([]pool.Pool, []bout.Bout, error) {
	entries := make([]poolstage.SeedEntry, len(competitors))
	for i, c := range competitors {
		entries[i] = poolstage.SeedEntry{CompetitorID: c.ID, Rating: c.Rating, Club: c.Team}
	}
	seeded, err := poolstage.GenerateSeed(entries, poolMaxFencers, rng)
	if err != nil {
		return nil, nil, fmt.Errorf("seed pools: %w", err)
	}

	pools := make([]pool.Pool, 0, len(seeded))
	bouts := make([]bout.Bout, 0, poolBoutTotal)
	for i, fencers := range seeded {
		p := pool.Pool{
			ID:          uuid.New(),
			PoolStageID: stage.ID,
			Number:      i + 1,
			Strip:       ptr(fmt.Sprintf("Strip %d", i+1)),
			StartedAt:   stage.StartedAt,
			CreatedAt:   stage.CreatedAt,
			UpdatedAt:   stage.CreatedAt,
		}
		pools = append(pools, p)

		for _, row := range pool.NewPoolLineup(p, fencers, tournamentID, poolPointsToWin, timeLimitSeconds).Bouts {
			bouts = append(bouts, poolBout(p, row, stage.CreatedAt))
		}
	}

	return pools, bouts, nil
}

func poolBout(p pool.Pool, row pool.PoolBout, createdAt time.Time) bout.Bout {
	return bout.Bout{
		ID:               uuid.New(),
		TournamentID:     row.TournamentID,
		Location:         row.Location,
		PoolID:           &p.ID,
		Slot:             &row.Slot,
		TimeLimitSeconds: &row.TimeLimitSeconds,
		PointsToWin:      row.PointsToWin,
		GroupNumber:      row.GroupNumber,
		Status:           bout.BoutStatusUpcoming,
		Competitor1ID:    row.Competitor1ID,
		Competitor2ID:    row.Competitor2ID,
		CreatedAt:        createdAt,
		UpdatedAt:        createdAt,
	}
}

// playPoolBouts ends the first count bouts in play order, slot by slot across the pools.
func playPoolBouts(p *player, bouts []bout.Bout, count int) {
	for slot := range boutsPerPool {
		for poolIndex := range poolCount {
			if count == 0 {
				return
			}
			p.play(&bouts[poolIndex*boutsPerPool+slot])
			count--
		}
	}
}
