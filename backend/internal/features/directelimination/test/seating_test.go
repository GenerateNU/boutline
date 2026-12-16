package test

import (
	"testing"

	"boutline/internal/features/directelimination"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
)

func seedsOf(n int) []uuid.UUID {
	seeds := make([]uuid.UUID, n)
	for i := range seeds {
		seeds[i] = drawID(i + 1)
	}

	return seeds
}

func TestNextRoundPairing(t *testing.T) {
	t.Parallel()

	winner1, winner2 := drawID(101), drawID(102)

	tests := []struct {
		name      string
		fencers   int
		roundSize int
		slot      int
		winners   map[int]uuid.UUID
		want      directelimination.TableauPairing
		wantReady bool
	}{
		{
			name: "4 fencers with one semifinal decided is not ready", fencers: 4, roundSize: 4, slot: 1,
			winners: map[int]uuid.UUID{1: winner1},
		},
		{
			name: "4 fencers with both semifinals decided meet in the final", fencers: 4, roundSize: 4, slot: 2,
			winners:   map[int]uuid.UUID{1: winner1, 2: winner2},
			want:      directelimination.TableauPairing{Slot: 1, Top: winner1, Bottom: winner2},
			wantReady: true,
		},
		{
			name: "3 fencers: the slot 2 winner meets the bye seed 1", fencers: 3, roundSize: 4, slot: 2,
			winners:   map[int]uuid.UUID{2: winner2},
			want:      directelimination.TableauPairing{Slot: 1, Top: drawID(1), Bottom: winner2},
			wantReady: true,
		},
		{
			name: "12 in 16: the slot 4 winner meets the bye seed 4", fencers: 12, roundSize: 16, slot: 4,
			winners:   map[int]uuid.UUID{4: winner1},
			want:      directelimination.TableauPairing{Slot: 2, Top: drawID(4), Bottom: winner1},
			wantReady: true,
		},
		{
			name: "16 in 16: a later round waits for its sibling", fencers: 16, roundSize: 8, slot: 2,
			winners: map[int]uuid.UUID{2: winner1},
		},
		{
			name: "5 in 8: two bye seeds meet without any winners", fencers: 5, roundSize: 8, slot: 3,
			want:      directelimination.TableauPairing{Slot: 2, Top: drawID(2), Bottom: drawID(3)},
			wantReady: true,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			got, ready := directelimination.NextRoundPairing(seedsOf(tt.fencers), tt.roundSize, tt.slot, tt.winners)

			assert.Equal(t, tt.wantReady, ready)
			assert.Equal(t, tt.want, got)
		})
	}
}
