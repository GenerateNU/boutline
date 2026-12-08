package directelimination

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/pool"

	"github.com/google/uuid"
)

var (
	ErrTableauBoutTied        = errs.Public("a tableau bout can't end tied; start overtime first", errs.ErrConflict)
	ErrDirectEliminationEnded = errs.Public("the direct elimination has already ended", errs.ErrConflict)
	ErrFinalNotEnded          = errs.Public("the final hasn't ended", errs.ErrConflict)
)

type AdvanceFunc func(ctx context.Context, repo AdvanceRepository, placement *TableauPlacement, endedAt time.Time) error

func IsAdvanceRefused(err error) bool {
	return errors.Is(err, ErrTableauBoutTied) || errors.Is(err, ErrDirectEliminationEnded)
}

func AdvanceWinner(ctx context.Context, repo AdvanceRepository, placement *TableauPlacement, endedAt time.Time) error {
	if placement == nil {
		return nil
	}
	tableau := placement.Tableau
	if tableau.Status == DirectEliminationStatusEnded {
		return ErrDirectEliminationEnded
	}

	next := (placement.Slot + 1) / 2
	feeders, err := repo.ListFeederBouts(ctx, tableau.ID, placement.RoundSize, next)
	if err != nil {
		return err
	}
	ended, winners, err := decideFeeders(feeders, placement.Slot)
	if err != nil {
		return err
	}

	if placement.RoundSize == 2 {
		return completeTableau(ctx, repo, tableau, endedAt)
	}

	seeds, err := repo.ListSeeds(ctx, tableau.ID)
	if err != nil {
		return err
	}
	pairing, ready := NextRoundPairing(seeds, placement.RoundSize, placement.Slot, winners)
	if !ready {
		return nil
	}

	return repo.CreateTableauBout(ctx, DrawBout{
		TournamentID:        ended.TournamentID,
		DirectEliminationID: tableau.ID,
		RoundSize:           placement.RoundSize / 2,
		Slot:                pairing.Slot,
		Competitor1ID:       pairing.Top,
		Competitor2ID:       pairing.Bottom,
		PointsToWin:         ended.PointsToWin,
		TimeLimitSeconds:    ended.TimeLimitSeconds,
		Status:              drawBoutStatusUpcoming,
	})
}

func decideFeeders(feeders []FeederBout, slot int) (FeederBout, map[int]uuid.UUID, error) {
	winners := make(map[int]uuid.UUID, 2)
	var ended *FeederBout
	for i, feeder := range feeders {
		if feeder.Status != directEliminationBoutStatusEnded {
			continue
		}
		winner := pool.WinnerID(feeder.Competitor1ID, feeder.Competitor2ID,
			feeder.Competitor1Score, feeder.Competitor2Score, feeder.AdvantageCompetitorID)
		if feeder.Slot == slot {
			if winner == nil {
				return FeederBout{}, nil, ErrTableauBoutTied
			}
			ended = &feeders[i]
		}
		if winner != nil {
			winners[feeder.Slot] = *winner
		}
	}
	if ended == nil {
		return FeederBout{}, nil, fmt.Errorf("advance from slot %d: the bout there has not ended", slot)
	}

	return *ended, winners, nil
}

func completeAfterFinal(ctx context.Context, repo AdvanceRepository, tableau LockedTableau, at time.Time) error {
	if tableau.Status == DirectEliminationStatusEnded {
		return ErrDirectEliminationEnded
	}
	ended, err := repo.HasEndedFinal(ctx, tableau.ID)
	if err != nil {
		return err
	}
	if !ended {
		return ErrFinalNotEnded
	}

	return completeTableau(ctx, repo, tableau, at)
}

func completeTableau(ctx context.Context, repo AdvanceRepository, tableau LockedTableau, at time.Time) error {
	if err := repo.CompleteDirectElimination(ctx, tableau.ID, at); err != nil {
		return err
	}

	return repo.EndEvent(ctx, tableau.EventID, at)
}
