package demo

import (
	"cmp"
	"math/rand/v2"
	"slices"
	"time"

	"boutline/internal/features/bout"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/pool"
	"boutline/internal/features/scoring"

	"github.com/google/uuid"
)

// advancePercent of 66 sends 16 of the 24 fencers to the tableau.
const advancePercent = 66

// deDraw is a drawn tableau and the bouts played in it.
type deDraw struct {
	de      directelimination.DirectElimination
	entries []directelimination.DrawEntry
	bouts   []bout.Bout
}

// drawTableau ranks the ended pool bouts and draws the tableau from them as the draw
// endpoint does, then plays its first bouts in round order. A bout of the next round
// appears once both of its feeders have ended.
func drawTableau(
	p *player,
	rng *rand.Rand,
	eventID, tournamentID uuid.UUID,
	competitorIDs []uuid.UUID,
	poolBouts []bout.Bout,
	poolScorings []scoring.Scoring,
	played int,
) (deDraw, error) {
	ranking := pool.RankPoolStage(competitorIDs, poolSheetRows(poolBouts, poolScorings))
	// Ties otherwise fall to random ids, which would change the draw from run to run.
	slices.SortStableFunc(ranking, func(a, b pool.StageRank) int {
		return cmp.Or(
			cmp.Compare(a.Standing.Place, b.Standing.Place),
			cmp.Compare(p.strength[a.CompetitorID], p.strength[b.CompetitorID]),
		)
	})
	draw, err := directelimination.DrawTableau(ranking, advancePercent, rng)
	if err != nil {
		return deDraw{}, err
	}

	drawnAt := p.timeline.between()
	result := deDraw{de: directelimination.DirectElimination{
		ID:        uuid.New(),
		Status:    directelimination.DirectEliminationStatusActive,
		EventID:   eventID,
		StartedAt: &drawnAt,
		CreatedAt: drawnAt,
		UpdatedAt: drawnAt,
	}}
	for i, id := range draw.Seeds {
		result.entries = append(result.entries, directelimination.DrawEntry{
			DirectEliminationID: result.de.ID, CompetitorID: id, Seed: i + 1, CreatedAt: drawnAt, UpdatedAt: drawnAt,
		})
	}

	round := make([]bout.Bout, 0, len(draw.FirstRound))
	for _, pairing := range draw.FirstRound {
		round = append(round, tableauBout(result.de.ID, tournamentID, draw.Size, pairing.Slot, pairing.Top, pairing.Bottom, drawnAt))
	}

	for len(round) > 0 {
		winners := make([]*uuid.UUID, len(round))
		for i := range round {
			if played > 0 {
				winner := p.play(&round[i])
				winners[i] = &winner
				played--
			}
			result.bouts = append(result.bouts, round[i])
		}
		round = nextRound(result.de.ID, tournamentID, round, winners)
	}

	return result, nil
}

// nextRound pairs the winners of neighbouring slots, the odd slot's winner on top.
func nextRound(deID, tournamentID uuid.UUID, round []bout.Bout, winners []*uuid.UUID) []bout.Bout {
	size := *round[0].RoundSize / 2
	if size < 2 {
		return nil
	}

	var next []bout.Bout
	for i := 0; i+1 < len(round); i += 2 {
		if winners[i] == nil || winners[i+1] == nil {
			continue
		}
		next = append(next, tableauBout(deID, tournamentID, size, i/2+1, *winners[i], *winners[i+1], *round[i+1].CompletedAt))
	}

	return next
}

func tableauBout(deID, tournamentID uuid.UUID, size, slot int, top, bottom uuid.UUID, createdAt time.Time) bout.Bout {
	return bout.Bout{
		ID:                  uuid.New(),
		TournamentID:        tournamentID,
		DirectEliminationID: &deID,
		RoundSize:           &size,
		Slot:                &slot,
		TimeLimitSeconds:    ptr(timeLimitSeconds),
		PointsToWin:         dePointsToWin,
		Status:              bout.BoutStatusUpcoming,
		Competitor1ID:       top,
		Competitor2ID:       bottom,
		CreatedAt:           createdAt,
		UpdatedAt:           createdAt,
	}
}

// poolSheetRows is the pool sheet's view of the bouts: each side's score summed from its touches.
func poolSheetRows(bouts []bout.Bout, scorings []scoring.Scoring) []pool.PoolSheetBoutRow {
	type side struct{ bout, competitor uuid.UUID }
	points := make(map[side]int, len(scorings))
	for _, s := range scorings {
		points[side{s.BoutID, s.CompetitorID}] += s.Points
	}

	rows := make([]pool.PoolSheetBoutRow, len(bouts))
	for i, b := range bouts {
		rows[i] = pool.PoolSheetBoutRow{
			ID:               b.ID,
			PoolID:           *b.PoolID,
			Slot:             *b.Slot,
			Status:           string(b.Status),
			Competitor1ID:    b.Competitor1ID,
			Competitor2ID:    b.Competitor2ID,
			Competitor1Score: points[side{b.ID, b.Competitor1ID}],
			Competitor2Score: points[side{b.ID, b.Competitor2ID}],
		}
	}

	return rows
}
