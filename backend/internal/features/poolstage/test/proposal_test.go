package test

import (
	"errors"
	"fmt"
	"net/http"
	"testing"
	"time"

	"boutline/internal/features/competitor"
	"boutline/internal/features/event"
	"boutline/internal/features/poolstage"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

var checkedInAt = time.Date(2026, 1, 1, 9, 0, 0, 0, time.UTC)

type proposalFixture struct {
	event event.Event
	stage poolstage.PoolStage
	repo  *FakePoolStageRepository
}

// newProposalFixture enters count competitors in the stage's event, all on different
// clubs unless clubs says otherwise.
func newProposalFixture(count, maxPerPool int, clubs map[int]string) *proposalFixture {
	f := &proposalFixture{event: seededEvent()}
	f.stage = seededPoolStage(poolstage.PoolStageStatusUpcoming, f.event.ID)
	f.stage.MaxCompetitorPerPool = maxPerPool
	f.repo = NewFakePoolStageRepository(f.stage)

	ratings := []competitor.Rating{"A", "B", "C", "D", "E", "U"}
	for n := 1; n <= count; n++ {
		club, ok := clubs[n]
		if !ok {
			club = fmt.Sprintf("Club %d", n)
		}
		f.enter(n, f.event.ID, ratings[n%len(ratings)], club)
	}

	return f
}

func (f *proposalFixture) enter(n int, eventID uuid.UUID, rating competitor.Rating, club string) {
	entered := poolstage.PoolStageCompetitor{
		ID:        competitorID(n),
		EventID:   eventID,
		FirstName: fmt.Sprintf("Fencer%d", n),
		LastName:  "Test",
		Rating:    rating,
		Team:      club,

		CheckedInAt: &checkedInAt,
	}
	if rating != "U" {
		entered.RatingYear = ptr(int16(26))
	}
	f.repo.Competitors[competitorID(n)] = entered
}

func (f *proposalFixture) checkOut(n int) {
	entered := f.repo.Competitors[competitorID(n)]
	entered.CheckedInAt = nil
	f.repo.Competitors[competitorID(n)] = entered
}

func (f *proposalFixture) propose(t *testing.T, ids ...string) (*poolstage.PoolStageProposalOutput, error) {
	t.Helper()

	return poolstage.NewPoolStageService(f.repo, NewFakeEventLookup(f.event), NewTestMemberships()).ProposePools(t.Context(),
		&poolstage.PoolStageProposalInput{ID: f.stage.ID.String(), Body: poolstage.PoolStageProposalBody{CompetitorIDs: ids}})
}

func competitorID(n int) uuid.UUID { return uuid.UUID{14: byte(n >> 8), 15: byte(n)} }

func competitorIDs(from, to int) []string {
	ids := make([]string, 0, to-from+1)
	for n := from; n <= to; n++ {
		ids = append(ids, competitorID(n).String())
	}

	return ids
}

func TestProposePoolsSplitsTheField(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		count      int
		maxPerPool int
		wantSizes  []int
	}{
		{name: "one pool when the field fits", count: 5, maxPerPool: 6, wantSizes: []int{5}},
		{name: "the fewest pools, balanced", count: 13, maxPerPool: 6, wantSizes: []int{5, 4, 4}},
		{name: "pools of exactly the minimum", count: 8, maxPerPool: 6, wantSizes: []int{4, 4}},
		{name: "never more than ten per pool, whatever the stage allows", count: 12, maxPerPool: 12, wantSizes: []int{6, 6}},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			f := newProposalFixture(tt.count, tt.maxPerPool, nil)
			out, err := f.propose(t, competitorIDs(1, tt.count)...)
			require.NoError(t, err)

			seen := map[string]bool{}
			sizes := make([]int, 0, len(out.Body.Pools))
			for i, proposed := range out.Body.Pools {
				assert.Equal(t, i+1, proposed.Number)
				sizes = append(sizes, len(proposed.Fencers))
				for _, fencer := range proposed.Fencers {
					assert.False(t, seen[fencer.CompetitorID], "competitor %s proposed twice", fencer.CompetitorID)
					seen[fencer.CompetitorID] = true

					stored := f.repo.Competitors[uuid.MustParse(fencer.CompetitorID)]
					assert.Equal(t, stored.FirstName, fencer.FirstName)
					assert.Equal(t, stored.LastName, fencer.LastName)
					assert.Equal(t, string(stored.Rating), fencer.Rating)
					assert.Equal(t, stored.RatingYear, fencer.RatingYear)
					assert.Equal(t, stored.Team, fencer.Team)
				}
			}
			assert.ElementsMatch(t, tt.wantSizes, sizes)
			assert.Len(t, seen, tt.count, "every competitor is proposed once")
		})
	}
}

func TestProposePoolsKeepsClubmatesApart(t *testing.T) {
	t.Parallel()

	f := newProposalFixture(8, 4, map[int]string{1: "Allez", 2: "Allez"})
	out, err := f.propose(t, competitorIDs(1, 8)...)
	require.NoError(t, err)

	poolOf := map[string]int{}
	for _, proposed := range out.Body.Pools {
		for _, fencer := range proposed.Fencers {
			poolOf[fencer.CompetitorID] = proposed.Number
		}
	}
	assert.NotEqual(t, poolOf[competitorID(1).String()], poolOf[competitorID(2).String()])
}

func TestProposePoolsRejects(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		prepare    func(f *proposalFixture)
		ids        []string
		wantCode   int
		wantDetail string
	}{
		{
			name:       "a competitor listed twice",
			ids:        []string{competitorID(1).String(), competitorID(2).String(), competitorID(1).String()},
			wantCode:   http.StatusBadRequest,
			wantDetail: fmt.Sprintf("competitor %s is listed more than once", competitorID(1)),
		},
		{
			name:       "a competitor that does not exist",
			ids:        []string{competitorID(1).String(), competitorID(99).String()},
			wantCode:   http.StatusBadRequest,
			wantDetail: fmt.Sprintf("competitor %s does not exist", competitorID(99)),
		},
		{
			name:       "a competitor entered in another event",
			prepare:    func(f *proposalFixture) { f.enter(9, uuid.New(), "A", "Elsewhere") },
			ids:        []string{competitorID(1).String(), competitorID(9).String()},
			wantCode:   http.StatusBadRequest,
			wantDetail: fmt.Sprintf("competitor %s is not entered in this pool stage's event", competitorID(9)),
		},
		{
			name:       "a competitor who isn't checked in",
			prepare:    func(f *proposalFixture) { f.checkOut(2) },
			ids:        competitorIDs(1, 4),
			wantCode:   http.StatusBadRequest,
			wantDetail: fmt.Sprintf("competitor %s is not checked in", competitorID(2)),
		},
		{
			name:       "too few checked-in fencers when none are listed",
			prepare:    func(f *proposalFixture) { f.checkOut(4) },
			wantCode:   http.StatusBadRequest,
			wantDetail: "3 competitors cannot be split into pools of 4 to 6 fencers",
		},
		{
			name:       "too few competitors for one pool",
			ids:        competitorIDs(1, 3),
			wantCode:   http.StatusBadRequest,
			wantDetail: "3 competitors cannot be split into pools of 4 to 6 fencers",
		},
		{
			name: "a field that would leave a pool under the minimum",
			prepare: func(f *proposalFixture) {
				for n := 5; n <= 7; n++ {
					f.enter(n, f.event.ID, "A", fmt.Sprintf("Club %d", n))
				}
			},
			ids:        competitorIDs(1, 7),
			wantCode:   http.StatusBadRequest,
			wantDetail: "7 competitors cannot be split into pools of 4 to 6 fencers",
		},
		{
			name: "a field that needs more pools than one create takes",
			prepare: func(f *proposalFixture) {
				f.stage.MaxCompetitorPerPool = 4
				f.repo.PoolStages[f.stage.ID] = f.stage
				for n := 5; n <= 404; n++ {
					f.enter(n, f.event.ID, "A", fmt.Sprintf("Club %d", n))
				}
			},
			ids:        competitorIDs(1, 404),
			wantCode:   http.StatusBadRequest,
			wantDetail: "404 competitors need 101 pools of at most 4 fencers, but at most 100 pools can be created at once",
		},
		{
			name:       "a pool stage that already has pools",
			prepare:    func(f *proposalFixture) { f.repo.PoolCounts[f.stage.ID] = PoolCount{Total: 1} },
			ids:        competitorIDs(1, 4),
			wantCode:   http.StatusConflict,
			wantDetail: "pools can only be proposed for a pool stage with no pools yet",
		},
		{
			name: "a pool stage that is no longer upcoming",
			prepare: func(f *proposalFixture) {
				f.stage.Status = poolstage.PoolStageStatusActive
				f.repo.PoolStages[f.stage.ID] = f.stage
			},
			ids:        competitorIDs(1, 4),
			wantCode:   http.StatusConflict,
			wantDetail: "pools can only be proposed for an upcoming pool stage",
		},
		{
			name:       "an unknown pool stage",
			prepare:    func(f *proposalFixture) { delete(f.repo.PoolStages, f.stage.ID) },
			ids:        competitorIDs(1, 4),
			wantCode:   http.StatusNotFound,
			wantDetail: "not found",
		},
		{
			name:       "a repository failure",
			prepare:    func(f *proposalFixture) { f.repo.Err = errors.New("connection refused") },
			ids:        competitorIDs(1, 4),
			wantCode:   http.StatusInternalServerError,
			wantDetail: "internal server error",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			f := newProposalFixture(4, 6, nil)
			if tt.prepare != nil {
				tt.prepare(f)
			}

			out, err := f.propose(t, tt.ids...)

			code, detail := apiError(t, err)
			assert.Equal(t, tt.wantCode, code)
			assert.Equal(t, tt.wantDetail, detail)
			assert.Nil(t, out)
		})
	}
}

func TestProposePoolsDefaultsToCheckedInFencers(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name    string
		prepare func(f *proposalFixture)
		wantIDs []string
	}{
		{name: "everyone is checked in", wantIDs: competitorIDs(1, 6)},
		{
			name:    "a fencer who isn't checked in is left out",
			prepare: func(f *proposalFixture) { f.checkOut(6) },
			wantIDs: competitorIDs(1, 5),
		},
		{
			name: "a checked-in fencer from another event is left out",
			prepare: func(f *proposalFixture) {
				f.enter(7, uuid.New(), "A", "Elsewhere")
			},
			wantIDs: competitorIDs(1, 6),
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			f := newProposalFixture(6, 6, nil)
			if tt.prepare != nil {
				tt.prepare(f)
			}

			out, err := f.propose(t)
			require.NoError(t, err)

			proposed := []string{}
			for _, pool := range out.Body.Pools {
				for _, fencer := range pool.Fencers {
					proposed = append(proposed, fencer.CompetitorID)
				}
			}
			assert.ElementsMatch(t, tt.wantIDs, proposed)
		})
	}
}
