package pool

import (
	"fmt"
	"testing"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
)

func competitorID(n int) uuid.UUID {
	return uuid.MustParse(fmt.Sprintf("d0000000-0000-4000-8000-%012d", n))
}

func fencersOf(ns ...int) []uuid.UUID {
	ids := make([]uuid.UUID, 0, len(ns))
	for _, n := range ns {
		ids = append(ids, competitorID(n))
	}

	return ids
}

func boutOf(status string, c1, score1, c2, score2 int) PoolSheetBoutRow {
	return PoolSheetBoutRow{
		ID:               uuid.New(),
		Status:           status,
		Competitor1ID:    competitorID(c1),
		Competitor2ID:    competitorID(c2),
		Competitor1Score: score1,
		Competitor2Score: score2,
	}
}

func standingOf(place, victories, matches, scored, received int) PoolStanding {
	standing := PoolStanding{
		Place:           place,
		Victories:       victories,
		Matches:         matches,
		TouchesScored:   scored,
		TouchesReceived: received,
		Indicator:       scored - received,
	}
	if matches > 0 {
		standing.VictoryRatio = float64(victories) / float64(matches)
	}

	return standing
}

func TestRankPoolFencers(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name    string
		fencers []uuid.UUID
		bouts   []PoolSheetBoutRow
		want    map[int]PoolStanding
	}{
		{
			name:    "pool 1 ranks by ratio, then indicator, then touches scored, ignoring unfinished bouts",
			fencers: fencersOf(1, 2, 3, 4),
			bouts: []PoolSheetBoutRow{
				boutOf("ended", 1, 5, 2, 2),
				boutOf("ended", 3, 5, 4, 3),
				boutOf("ended", 1, 5, 3, 4),
				boutOf("ended", 2, 2, 4, 5),
				boutOf("active", 1, 2, 4, 2),
				boutOf("upcoming", 2, 0, 3, 0),
			},
			want: map[int]PoolStanding{
				1: standingOf(1, 2, 2, 10, 6),
				3: standingOf(2, 1, 2, 9, 8),
				4: standingOf(3, 1, 2, 8, 7),
				2: standingOf(4, 0, 2, 4, 10),
			},
		},
		{
			name:    "pool 2 ranks by indicator when ratios are equal",
			fencers: fencersOf(5, 6, 7, 8),
			bouts: []PoolSheetBoutRow{
				boutOf("ended", 5, 5, 6, 1),
				boutOf("ended", 7, 4, 8, 5),
			},
			want: map[int]PoolStanding{
				5: standingOf(1, 1, 1, 5, 1),
				8: standingOf(2, 1, 1, 5, 4),
				7: standingOf(3, 0, 1, 4, 5),
				6: standingOf(4, 0, 1, 1, 5),
			},
		},
		{
			name:    "no bouts leaves every fencer tied for first with zeros",
			fencers: fencersOf(1, 2, 3),
			want: map[int]PoolStanding{
				1: standingOf(1, 0, 0, 0, 0),
				2: standingOf(1, 0, 0, 0, 0),
				3: standingOf(1, 0, 0, 0, 0),
			},
		},
		{
			name:    "exact ties share a place and the next place is skipped",
			fencers: fencersOf(1, 2, 3),
			bouts: []PoolSheetBoutRow{
				boutOf("ended", 1, 5, 3, 0),
				boutOf("ended", 2, 5, 3, 0),
			},
			want: map[int]PoolStanding{
				1: standingOf(1, 1, 1, 5, 0),
				2: standingOf(1, 1, 1, 5, 0),
				3: standingOf(3, 0, 2, 0, 10),
			},
		},
		{
			name:    "a fencer with no finished bouts has a ratio of 0 and ranks by indicator",
			fencers: fencersOf(1, 2, 3),
			bouts:   []PoolSheetBoutRow{boutOf("ended", 1, 5, 2, 3)},
			want: map[int]PoolStanding{
				1: standingOf(1, 1, 1, 5, 3),
				3: standingOf(2, 0, 0, 0, 0),
				2: standingOf(3, 0, 1, 3, 5),
			},
		},
		{
			name:    "ratios with different match counts compare as exact fractions",
			fencers: fencersOf(1, 2, 3, 4),
			bouts: []PoolSheetBoutRow{
				boutOf("ended", 1, 5, 2, 0),
				boutOf("ended", 1, 5, 3, 0),
				boutOf("ended", 4, 5, 1, 0),
				boutOf("ended", 2, 5, 3, 0),
			},
			want: map[int]PoolStanding{
				4: standingOf(1, 1, 1, 5, 0),
				1: standingOf(2, 2, 3, 10, 5),
				2: standingOf(3, 1, 2, 5, 5),
				3: standingOf(4, 0, 2, 0, 10),
			},
		},
		{
			name:    "an ended tied score is a match for both and a victory for neither",
			fencers: fencersOf(1, 2),
			bouts:   []PoolSheetBoutRow{boutOf("ended", 1, 3, 2, 3)},
			want: map[int]PoolStanding{
				1: standingOf(1, 0, 1, 3, 3),
				2: standingOf(1, 0, 1, 3, 3),
			},
		},
		{
			name:    "a bout side that is not a fencer in the pool is ignored",
			fencers: fencersOf(1),
			bouts:   []PoolSheetBoutRow{boutOf("ended", 1, 5, 9, 1)},
			want: map[int]PoolStanding{
				1: standingOf(1, 1, 1, 5, 1),
			},
		},
		{
			name:    "fencers from two pools interleave by exact ratio, then indicator",
			fencers: fencersOf(1, 2, 3, 4, 5, 6, 7),
			bouts: []PoolSheetBoutRow{
				boutOf("ended", 1, 5, 2, 0),
				boutOf("ended", 1, 5, 3, 1),
				boutOf("ended", 4, 5, 1, 4),
				boutOf("ended", 5, 5, 6, 0),
				boutOf("ended", 7, 5, 5, 3),
			},
			want: map[int]PoolStanding{
				7: standingOf(1, 1, 1, 5, 3),
				4: standingOf(2, 1, 1, 5, 4),
				1: standingOf(3, 2, 3, 14, 6),
				5: standingOf(4, 1, 2, 8, 5),
				3: standingOf(5, 0, 1, 1, 5),
				2: standingOf(6, 0, 1, 0, 5),
				6: standingOf(6, 0, 1, 0, 5),
			},
		},
		{
			name:    "a full tie across pools shares a place and the next place is skipped",
			fencers: fencersOf(1, 2, 3, 4, 5),
			bouts: []PoolSheetBoutRow{
				boutOf("ended", 1, 5, 2, 0),
				boutOf("ended", 3, 5, 4, 0),
			},
			want: map[int]PoolStanding{
				1: standingOf(1, 1, 1, 5, 0),
				3: standingOf(1, 1, 1, 5, 0),
				5: standingOf(3, 0, 0, 0, 0),
				2: standingOf(4, 0, 1, 0, 5),
				4: standingOf(4, 0, 1, 0, 5),
			},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			got := RankPoolFencers(tt.fencers, tt.bouts)

			assert.Len(t, got, len(tt.want))
			for n, want := range tt.want {
				assert.Equal(t, want, got[competitorID(n)], "competitor %d", n)
			}
		})
	}
}

func TestPoolSheetWinnerID(t *testing.T) {
	t.Parallel()

	one, two := competitorID(1), competitorID(2)
	tiedWithAdvantage := boutOf("ended", 1, 4, 2, 4)
	tiedWithAdvantage.AdvantageCompetitorID = &two
	aheadWithOtherAdvantage := boutOf("ended", 1, 5, 2, 3)
	aheadWithOtherAdvantage.AdvantageCompetitorID = &two

	tests := []struct {
		name string
		bout PoolSheetBoutRow
		want *uuid.UUID
	}{
		{name: "ended tied goes to advantage", bout: tiedWithAdvantage, want: &two},
		{name: "higher score beats advantage", bout: aheadWithOtherAdvantage, want: &one},
		{name: "ended with competitor 1 ahead", bout: boutOf("ended", 1, 5, 2, 3), want: &one},
		{name: "ended with competitor 2 ahead", bout: boutOf("ended", 1, 2, 2, 5), want: &two},
		{name: "ended tied", bout: boutOf("ended", 1, 4, 2, 4)},
		{name: "active has no winner", bout: boutOf("active", 1, 5, 2, 0)},
		{name: "upcoming has no winner", bout: boutOf("upcoming", 1, 0, 2, 0)},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			assert.Equal(t, tt.want, poolSheetWinnerID(tt.bout))
		})
	}
}

func TestRankPoolStage(t *testing.T) {
	t.Parallel()

	type placed struct{ competitor, place int }

	tests := []struct {
		name    string
		fencers []uuid.UUID
		bouts   []PoolSheetBoutRow
		want    []placed
	}{
		{
			name:    "pools of different sizes are ranked by victory ratio, not victory count",
			fencers: fencersOf(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11),
			bouts: []PoolSheetBoutRow{
				boutOf("ended", 1, 5, 2, 0),
				boutOf("ended", 1, 5, 3, 0),
				boutOf("ended", 4, 5, 1, 0),
				boutOf("ended", 5, 5, 6, 0),
				boutOf("ended", 5, 5, 7, 0),
				boutOf("ended", 5, 5, 8, 0),
				boutOf("ended", 9, 5, 5, 0),
				boutOf("ended", 10, 5, 5, 0),
				boutOf("ended", 11, 5, 5, 0),
			},
			want: []placed{
				{4, 1}, {9, 1}, {10, 1}, {11, 1},
				{1, 5},
				{5, 6},
				{2, 7}, {3, 7}, {6, 7}, {7, 7}, {8, 7},
			},
		},
		{
			name:    "an exact tie shares a place and the next place skips",
			fencers: fencersOf(1, 2, 3, 4),
			bouts: []PoolSheetBoutRow{
				boutOf("ended", 1, 5, 2, 0),
				boutOf("ended", 3, 5, 4, 0),
			},
			want: []placed{{1, 1}, {3, 1}, {2, 3}, {4, 3}},
		},
		{
			name:    "equal places are ordered by competitor id whatever the input order",
			fencers: fencersOf(3, 1, 2),
			want:    []placed{{1, 1}, {2, 1}, {3, 1}},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			got := RankPoolStage(tt.fencers, tt.bouts)

			gotPlaced := make([]placed, 0, len(got))
			for _, rank := range got {
				for n := 1; n <= len(tt.fencers); n++ {
					if competitorID(n) == rank.CompetitorID {
						gotPlaced = append(gotPlaced, placed{n, rank.Standing.Place})
					}
				}
			}
			assert.Equal(t, tt.want, gotPlaced)
		})
	}
}

func TestWinnerID(t *testing.T) {
	t.Parallel()

	a, b := competitorID(1), competitorID(2)
	tests := []struct {
		name      string
		s1, s2    int
		advantage *uuid.UUID
		want      *uuid.UUID
	}{
		{"higher first score wins", 5, 3, nil, &a},
		{"higher second score wins", 3, 5, nil, &b},
		{"higher score beats advantage", 5, 3, &b, &a},
		{"tie goes to advantage", 4, 4, &b, &b},
		{"tie without advantage has no winner", 4, 4, nil, nil},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			assert.Equal(t, tt.want, WinnerID(a, b, tt.s1, tt.s2, tt.advantage))
		})
	}
}

func TestRankPoolFencersAdvantageWinsTiedBout(t *testing.T) {
	t.Parallel()

	tied := boutOf("ended", 1, 4, 2, 4)
	advantage := competitorID(2)
	tied.AdvantageCompetitorID = &advantage

	got := RankPoolFencers(fencersOf(1, 2), []PoolSheetBoutRow{tied})

	assert.Equal(t, 1, got[competitorID(2)].Victories)
	assert.Equal(t, 0, got[competitorID(1)].Victories)
	assert.Equal(t, 1, got[competitorID(2)].Place)
}
