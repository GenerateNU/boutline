package test

import (
	"testing"
	"time"

	"boutline/internal/features/directelimination"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func endedFeeder(slot int, top, bottom uuid.UUID, topScore, bottomScore int) directelimination.FeederBout {
	return directelimination.FeederBout{
		Slot: slot, Status: "ended", PointsToWin: 15, TimeLimitSeconds: 180,
		Competitor1ID: top, Competitor2ID: bottom, Competitor1Score: topScore, Competitor2Score: bottomScore,
	}
}

func TestAdvanceWinner(t *testing.T) {
	t.Parallel()

	seeds := seedsOf(4)
	endedAt := time.Now().UTC()
	placed := func(status directelimination.DirectEliminationStatus, roundSize, slot int) *directelimination.TableauPlacement {
		return &directelimination.TableauPlacement{
			Tableau:   directelimination.LockedTableau{ID: uuid.New(), EventID: uuid.New(), Status: status},
			RoundSize: roundSize,
			Slot:      slot,
		}
	}
	active := directelimination.DirectEliminationStatusActive

	tests := []struct {
		name          string
		placement     *directelimination.TableauPlacement
		feeders       []directelimination.FeederBout
		seeds         []uuid.UUID
		wantErr       error
		wantSeated    []uuid.UUID // top and bottom of the one bout seated
		wantCompleted bool
	}{
		{
			name: "a bout outside a tableau changes nothing",
		},
		{
			name:      "an ended direct elimination refuses the end",
			placement: placed(directelimination.DirectEliminationStatusEnded, 4, 2),
			feeders:   []directelimination.FeederBout{endedFeeder(2, seeds[1], seeds[2], 15, 9)},
			wantErr:   directelimination.ErrDirectEliminationEnded,
		},
		{
			name:      "a tie with no advantage refuses the end",
			placement: placed(active, 4, 2),
			feeders:   []directelimination.FeederBout{endedFeeder(2, seeds[1], seeds[2], 9, 9)},
			wantErr:   directelimination.ErrTableauBoutTied,
		},
		{
			name:      "an overtime advantage decides a tie",
			placement: placed(active, 4, 2),
			feeders: func() []directelimination.FeederBout {
				tied := endedFeeder(2, seeds[1], seeds[2], 9, 9)
				tied.AdvantageCompetitorID = &seeds[2]
				return []directelimination.FeederBout{endedFeeder(1, seeds[0], seeds[3], 15, 3), tied}
			}(),
			seeds:      seeds,
			wantSeated: []uuid.UUID{seeds[0], seeds[2]},
		},
		{
			name:      "waits while the sibling bout is still being fenced",
			placement: placed(active, 4, 2),
			feeders: []directelimination.FeederBout{
				{Slot: 1, Status: "active", Competitor1ID: seeds[0], Competitor2ID: seeds[3], Competitor1Score: 14},
				endedFeeder(2, seeds[1], seeds[2], 15, 9),
			},
			seeds: seeds,
		},
		{
			name:      "seats both winners once the sibling has ended",
			placement: placed(active, 4, 2),
			feeders: []directelimination.FeederBout{
				endedFeeder(1, seeds[0], seeds[3], 15, 3),
				endedFeeder(2, seeds[1], seeds[2], 4, 15),
			},
			seeds:      seeds,
			wantSeated: []uuid.UUID{seeds[0], seeds[2]},
		},
		{
			name:       "a first-round winner meets the bye seed above it",
			placement:  placed(active, 4, 2),
			feeders:    []directelimination.FeederBout{endedFeeder(2, seeds[1], seeds[2], 15, 9)},
			seeds:      seeds[:3],
			wantSeated: []uuid.UUID{seeds[0], seeds[1]},
		},
		{
			name:          "the final completes the direct elimination and its event",
			placement:     placed(active, 2, 1),
			feeders:       []directelimination.FeederBout{endedFeeder(1, seeds[0], seeds[1], 15, 12)},
			wantCompleted: true,
		},
		{
			name:      "a tied final refuses the end",
			placement: placed(active, 2, 1),
			feeders:   []directelimination.FeederBout{endedFeeder(1, seeds[0], seeds[1], 12, 12)},
			wantErr:   directelimination.ErrTableauBoutTied,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := &FakeAdvanceRepository{Feeders: tt.feeders, Seeds: tt.seeds}
			err := directelimination.AdvanceWinner(t.Context(), repo, tt.placement, endedAt)

			if tt.wantErr != nil {
				require.ErrorIs(t, err, tt.wantErr)
				assert.True(t, directelimination.IsAdvanceRefused(err))
			} else {
				require.NoError(t, err)
			}

			if tt.wantSeated == nil {
				assert.Empty(t, repo.Seated)
			} else {
				require.Len(t, repo.Seated, 1)
				seated := repo.Seated[0]
				assert.Equal(t, tt.wantSeated, []uuid.UUID{seated.Competitor1ID, seated.Competitor2ID})
				assert.Equal(t, tt.placement.Tableau.ID, seated.DirectEliminationID)
				assert.Equal(t, []int{2, 1}, []int{seated.RoundSize, seated.Slot})
				assert.Equal(t, []int{15, 180}, []int{seated.PointsToWin, seated.TimeLimitSeconds})
				assert.Equal(t, "upcoming", seated.Status)
			}

			if tt.wantCompleted {
				require.NotNil(t, repo.CompletedAt)
				require.NotNil(t, repo.EventCompletedAt)
				assert.Equal(t, endedAt, *repo.CompletedAt)
				assert.Equal(t, endedAt, *repo.EventCompletedAt)
			} else {
				assert.Nil(t, repo.CompletedAt)
				assert.Nil(t, repo.EventCompletedAt)
			}
		})
	}
}
