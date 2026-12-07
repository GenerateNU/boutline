package test

import (
	"errors"
	"net/http"
	"testing"
	"time"

	"boutline/internal/features/pool"
	"boutline/internal/features/poolstage"
	"boutline/internal/features/tournament"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func seededPoolStage() poolstage.PoolStage {
	return poolstage.PoolStage{
		ID:                   uuid.New(),
		EventID:              uuid.New(),
		MaxCompetitorPerPool: 4,
		Status:               poolstage.PoolStageStatusUpcoming,
	}
}

func seededPool(poolStageID uuid.UUID) pool.Pool {
	return pool.Pool{ID: uuid.New(), PoolStageID: poolStageID}
}

func apiError(t *testing.T, err error) (int, string) {
	t.Helper()

	var model *huma.ErrorModel
	require.ErrorAs(t, err, &model)

	return model.Status, model.Detail
}

func ptr[T any](v T) *T { return &v }

// competitor returns a deterministic id whose bytewise order follows n.
func competitor(n int) uuid.UUID { return uuid.UUID{15: byte(n)} }

type createFixture struct {
	stage      poolstage.PoolStage
	otherStage poolstage.PoolStage
	tournament uuid.UUID
	referee    uuid.UUID
	repo       *FakePoolRepository
	lookup     *FakePoolStageLookup
}

func newCreateFixture() *createFixture {
	f := &createFixture{
		stage:      seededPoolStage(),
		otherStage: seededPoolStage(),
		tournament: TestTournamentID,
		referee:    uuid.New(),
		repo:       NewFakePoolRepository(),
	}
	// Create reads the stage under its lock, from the repository. The lookup only
	// names the stage's tournament, for the role check that runs before the lock.
	f.lookup = NewFakePoolStageLookup(f.stage, f.otherStage)
	f.lockStage(f.stage)
	f.lockStage(f.otherStage)

	for n := 1; n <= 10; n++ {
		f.repo.Competitors[competitor(n)] = pool.PoolEntrant{ID: competitor(n), EventID: f.stage.EventID, CheckedIn: true}
	}

	return f
}

func (f *createFixture) updateStage(change func(*poolstage.PoolStage)) {
	change(&f.stage)
	f.lockStage(f.stage)
}

// lockStage stores what pool create reads from the stage row it locks.
func (f *createFixture) lockStage(stage poolstage.PoolStage) {
	f.repo.Stages[stage.ID] = pool.LockedPoolStage{
		Status:               stage.Status,
		MaxCompetitorPerPool: stage.MaxCompetitorPerPool,
		EventID:              stage.EventID,
		TournamentID:         f.tournament,
		TournamentStatus:     tournament.TournamentStatusActive,
	}
}

func (f *createFixture) item(number int, fencers ...int) pool.PoolCreateItem {
	return pool.PoolCreateItem{PoolStageID: f.stage.ID.String(), Number: number, Fencers: fencerIDs(fencers...)}
}

func (f *createFixture) body(items ...pool.PoolCreateItem) pool.PoolCreateBody {
	return pool.PoolCreateBody{Pools: items, PointsToWin: 5, TimeLimitSeconds: 180}
}

// seedPool stores a pool with a bout between each pair of its listed fencers.
func (f *createFixture) seedPool(stageID uuid.UUID, number int, fencers ...int) {
	seeded := pool.Pool{ID: uuid.New(), PoolStageID: stageID, Number: number}
	f.repo.Pools[seeded.ID] = seeded
	for i := 0; i+1 < len(fencers); i++ {
		f.repo.Bouts = append(f.repo.Bouts, pool.PoolBout{
			ID:            uuid.New(),
			PoolID:        seeded.ID,
			Competitor1ID: competitor(fencers[i]),
			Competitor2ID: competitor(fencers[i+1]),
		})
	}
}

func TestCreatePools(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		setup      func(f *createFixture)
		items      func(f *createFixture) []pool.PoolCreateItem
		wantCode   int
		wantDetail string
		caller     Caller // the zero value is the tournament admin
	}{
		{
			name: "creates pools in an upcoming stage",
			items: func(f *createFixture) []pool.PoolCreateItem {
				return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4), f.item(2, 5, 6, 7, 8)}
			},
		},
		{
			name: "accepts a number used in another pool stage",
			setup: func(f *createFixture) {
				f.seedPool(f.otherStage.ID, 1, 6, 7)
			},
			items: func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4)} },
		},
		{
			name: "allows ten fencers when the stage allows more",
			setup: func(f *createFixture) {
				f.updateStage(func(s *poolstage.PoolStage) { s.MaxCompetitorPerPool = 12 })
			},
			items: func(f *createFixture) []pool.PoolCreateItem {
				return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10)}
			},
		},
		{
			name: "rejects pools from different pool stages",
			items: func(f *createFixture) []pool.PoolCreateItem {
				other := f.item(2, 5, 6, 7, 8)
				other.PoolStageID = f.otherStage.ID.String()

				return []pool.PoolCreateItem{f.item(1, 1, 2), other}
			},
			wantCode:   http.StatusBadRequest,
			wantDetail: "every pool must belong to the same pool stage",
		},
		{
			name: "rejects a competitor listed twice in one pool",
			items: func(f *createFixture) []pool.PoolCreateItem {
				return []pool.PoolCreateItem{f.item(1, 1, 2, 1)}
			},
			wantCode:   http.StatusBadRequest,
			wantDetail: "competitor " + competitor(1).String() + " is listed more than once",
		},
		{
			name: "rejects a competitor listed in two pools",
			items: func(f *createFixture) []pool.PoolCreateItem {
				return []pool.PoolCreateItem{f.item(1, 1, 2), f.item(2, 3, 2)}
			},
			wantCode:   http.StatusBadRequest,
			wantDetail: "competitor " + competitor(2).String() + " is listed more than once",
		},
		{
			name: "rejects a pool stage that does not exist",
			setup: func(f *createFixture) {
				delete(f.repo.Stages, f.stage.ID)
			},
			items:      func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4)} },
			wantCode:   http.StatusBadRequest,
			wantDetail: "pool_stage_id must reference an existing pool stage",
		},
		{
			name: "rejects a pool stage that is not upcoming",
			setup: func(f *createFixture) {
				f.updateStage(func(s *poolstage.PoolStage) { s.Status = poolstage.PoolStageStatusActive })
			},
			items:      func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4)} },
			wantCode:   http.StatusConflict,
			wantDetail: "pools can only be created in an upcoming pool stage",
		},
		{
			name: "rejects a tournament that is not active",
			setup: func(f *createFixture) {
				locked := f.repo.Stages[f.stage.ID]
				locked.TournamentStatus = tournament.TournamentStatusPending
				f.repo.Stages[f.stage.ID] = locked
			},
			items:      func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4)} },
			wantCode:   http.StatusConflict,
			wantDetail: "pools can only be created in an active tournament",
		},
		{
			name: "rejects a pool above the stage's max_competitor_per_pool",
			items: func(f *createFixture) []pool.PoolCreateItem {
				return []pool.PoolCreateItem{f.item(7, 1, 2, 3, 4, 5)}
			},
			wantCode:   http.StatusBadRequest,
			wantDetail: "pool 7 can have at most 4 fencers",
		},
		{
			name: "rejects a pool of three",
			items: func(f *createFixture) []pool.PoolCreateItem {
				return []pool.PoolCreateItem{f.item(3, 1, 2, 3)}
			},
			wantCode:   http.StatusBadRequest,
			wantDetail: "pool 3 must have at least 4 fencers",
		},
		{
			name: "names the first unknown competitor in request order",
			items: func(f *createFixture) []pool.PoolCreateItem {
				return []pool.PoolCreateItem{f.item(1, 1, 20, 21, 2)}
			},
			wantCode:   http.StatusBadRequest,
			wantDetail: "competitor " + competitor(20).String() + " does not exist",
		},
		{
			name: "rejects a competitor from another event",
			setup: func(f *createFixture) {
				f.repo.Competitors[competitor(2)] = pool.PoolEntrant{ID: competitor(2), EventID: f.otherStage.EventID}
			},
			items:      func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4)} },
			wantCode:   http.StatusBadRequest,
			wantDetail: "competitor " + competitor(2).String() + " is not entered in the pool stage's event",
		},
		{
			name: "rejects a competitor who isn't checked in",
			setup: func(f *createFixture) {
				f.repo.Competitors[competitor(3)] = pool.PoolEntrant{ID: competitor(3), EventID: f.stage.EventID}
			},
			items:      func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4)} },
			wantCode:   http.StatusBadRequest,
			wantDetail: "competitor " + competitor(3).String() + " is not checked in",
		},
		{
			name: "rejects a competitor already in a pool of the stage under a new number",
			setup: func(f *createFixture) {
				f.seedPool(f.stage.ID, 1, 3, 4)
			},
			items:      func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(2, 1, 2, 4, 5)} },
			wantCode:   http.StatusConflict,
			wantDetail: "competitor " + competitor(4).String() + " is already in a pool in this pool stage",
		},
		{
			name: "accepts a competitor already in a pool of another stage",
			setup: func(f *createFixture) {
				f.seedPool(f.otherStage.ID, 1, 1, 2)
			},
			items: func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4)} },
		},
		{
			name: "reports a repository failure as a server error",
			setup: func(f *createFixture) {
				f.repo.Err = errors.New("connection refused")
			},
			items:      func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4)} },
			wantCode:   http.StatusInternalServerError,
			wantDetail: "internal server error",
		},
		{
			name:       "refuses a caller who is not signed in",
			items:      func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4)} },
			caller:     CallerNone,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a caller outside the tournament",
			items:      func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4)} },
			caller:     CallerStranger,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a referee",
			items:      func(f *createFixture) []pool.PoolCreateItem { return []pool.PoolCreateItem{f.item(1, 1, 2, 3, 4)} },
			caller:     CallerReferee,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			f := newCreateFixture()
			if tt.setup != nil {
				tt.setup(f)
			}
			items := tt.items(f)
			poolsBefore, boutsBefore := len(f.repo.Pools), len(f.repo.Bouts)

			out, err := pool.NewPoolService(f.repo, f.lookup, NewTestMemberships(), NewTestMemberships()).
				CreatePools(tt.caller.Context(t.Context()), &pool.PoolCreateInput{Body: f.body(items...)})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Nil(t, out)
				assert.Len(t, f.repo.Pools, poolsBefore)
				assert.Len(t, f.repo.Bouts, boutsBefore)

				return
			}

			require.NoError(t, err)
			assert.Len(t, out.Body.Data, len(items))
			assert.Len(t, f.repo.Pools, poolsBefore+len(items))
		})
	}
}

// poolBoutPairs are the seat pairs of the standard bout order, by pool size.
var poolBoutPairs = map[int][][2]int{
	4: {{1, 4}, {2, 3}, {1, 3}, {2, 4}, {3, 4}, {1, 2}},
	5: {{1, 2}, {3, 4}, {5, 1}, {2, 3}, {5, 4}, {1, 3}, {2, 5}, {4, 1}, {3, 5}, {4, 2}},
}

// Seating and the bout order itself are covered by newPoolLineup's tests; this checks the
// service hands each pool to it and stores what comes back.
func TestCreatePoolsStoresPoolsWithTheirBouts(t *testing.T) {
	t.Parallel()

	f := newCreateFixture()
	startTime := time.Date(2026, 10, 24, 9, 30, 0, 0, time.UTC)
	first := f.item(2, 3, 1, 4, 2)
	first.Strip, first.RefereeID, first.StartTime = ptr("Strip A"), ptr(f.referee.String()), &startTime
	body := f.body(first, f.item(1, 7, 5, 6, 8))
	body.PointsToWin, body.TimeLimitSeconds = 15, 540

	out, err := pool.NewPoolService(f.repo, f.lookup, NewTestMemberships(), NewTestMemberships()).CreatePools(CallerAdmin.Context(t.Context()), &pool.PoolCreateInput{Body: body})

	require.NoError(t, err)
	require.Len(t, out.Body.Data, 2)
	// Fencers keep the order the request lists them in.
	wantSeating := [][]int{{3, 1, 4, 2}, {7, 5, 6, 8}}
	for i, created := range out.Body.Data {
		item := body.Pools[i]
		assert.Equal(t, item.Number, created.Number, "pools come back in request order")
		assert.Equal(t, item.StartTime, created.StartTime)

		for seat, n := range wantSeating[i] {
			assert.Equal(t, pool.PoolCreatedFencer{CompetitorID: competitor(n).String(), Position: seat + 1}, created.Fencers[seat])
		}

		stored := boutsOf(f.repo, created.ID)
		require.Len(t, stored, len(poolBoutPairs[len(wantSeating[i])]))
		for k, bout := range stored {
			assert.Equal(t, created.Bouts[k].ID, bout.ID.String())
			assert.Equal(t, k+1, bout.Slot)
			assert.Equal(t, f.tournament, bout.TournamentID)
			assert.Equal(t, item.Strip, bout.Location)
			assert.Equal(t, item.Number, bout.GroupNumber)
			assert.Equal(t, "upcoming", bout.Status)
			assert.Equal(t, 15, bout.PointsToWin)
			assert.Equal(t, 540, bout.TimeLimitSeconds)
		}
	}
	assert.Equal(t, &f.referee, boutsOf(f.repo, out.Body.Data[0].ID)[0].RefereeID)
	assert.Nil(t, boutsOf(f.repo, out.Body.Data[1].ID)[0].RefereeID)
}

func boutsOf(repo *FakePoolRepository, poolID string) []pool.PoolBout {
	var found []pool.PoolBout
	for _, bout := range repo.Bouts {
		if bout.PoolID.String() == poolID {
			found = append(found, bout)
		}
	}

	return found
}

func TestListPools(t *testing.T) {
	t.Parallel()

	stageID := uuid.New()
	mixed := []pool.Pool{
		seededPool(stageID),
		seededPool(stageID),
		seededPool(uuid.New()),
	}

	tests := []struct {
		name      string
		input     *pool.PoolListInput
		wantTotal int64
		wantLimit int
		wantCode  int
	}{
		{
			name:      "filters by pool_stage_id",
			input:     &pool.PoolListInput{PoolStageID: stageID.String()},
			wantTotal: 2,
			wantLimit: pool.PoolDefaultPageSize,
		},
		{
			name:      "clamps a limit above the maximum",
			input:     &pool.PoolListInput{Limit: 500},
			wantTotal: 3,
			wantLimit: pool.PoolMaxPageSize,
		},
		{
			name:     "rejects a bad pool_stage_id",
			input:    &pool.PoolListInput{PoolStageID: "not-a-uuid"},
			wantCode: http.StatusBadRequest,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			out, err := pool.NewPoolService(NewFakePoolRepository(mixed...), NewFakePoolStageLookup(), NewTestMemberships(), NewTestMemberships()).
				ListPools(t.Context(), tt.input)

			if tt.wantCode != 0 {
				code, _ := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Nil(t, out)

				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.wantTotal, out.Body.Total)
			assert.Equal(t, tt.wantLimit, out.Body.Limit)
		})
	}
}

func TestUpdatePoolByID(t *testing.T) {
	t.Parallel()

	referee := uuid.New()
	startTime := time.Date(2026, 10, 24, 9, 30, 0, 0, time.UTC)
	stored := seededPool(uuid.New())
	stored.Number = 1
	sibling := seededPool(stored.PoolStageID)
	sibling.Number = 2

	tests := []struct {
		name       string
		id         string
		body       pool.PoolUpdateBody
		caller     Caller
		wantCode   int
		wantDetail string
	}{
		{
			name: "assigns a referee",
			id:   stored.ID.String(),
			body: pool.PoolUpdateBody{RefereeID: ptr(referee.String())},
		},
		{
			name: "updates number, strip and start_time",
			id:   stored.ID.String(),
			body: pool.PoolUpdateBody{Number: ptr(3), Strip: ptr("Strip 4"), StartTime: &startTime},
		},
		{
			name:       "rejects a number already used in the pool stage",
			id:         stored.ID.String(),
			body:       pool.PoolUpdateBody{Number: ptr(2)},
			wantCode:   http.StatusConflict,
			wantDetail: "a pool with this number already exists in the pool stage",
		},
		{
			name:       "refuses an empty patch",
			id:         stored.ID.String(),
			body:       pool.PoolUpdateBody{},
			wantCode:   http.StatusBadRequest,
			wantDetail: "provide at least one field to update",
		},
		{
			name:       "rejects a bad referee_id",
			id:         stored.ID.String(),
			body:       pool.PoolUpdateBody{RefereeID: ptr("not-a-uuid")},
			wantCode:   http.StatusBadRequest,
			wantDetail: "referee_id must be a valid uuid",
		},
		{
			name:       "rejects a bad id",
			id:         "not-a-uuid",
			body:       pool.PoolUpdateBody{RefereeID: ptr(referee.String())},
			wantCode:   http.StatusBadRequest,
			wantDetail: "id must be a valid uuid",
		},
		{
			name:     "reports an unknown id as not found",
			id:       uuid.New().String(),
			body:     pool.PoolUpdateBody{RefereeID: ptr(referee.String())},
			wantCode: http.StatusNotFound,
		},
		{
			name:       "refuses a caller who is not signed in",
			id:         stored.ID.String(),
			body:       pool.PoolUpdateBody{RefereeID: ptr(referee.String())},
			caller:     CallerNone,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a caller outside the tournament",
			id:         stored.ID.String(),
			body:       pool.PoolUpdateBody{RefereeID: ptr(referee.String())},
			caller:     CallerStranger,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a referee",
			id:         stored.ID.String(),
			body:       pool.PoolUpdateBody{RefereeID: ptr(referee.String())},
			caller:     CallerReferee,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakePoolRepository(stored, sibling)
			out, err := pool.NewPoolService(repo, NewFakePoolStageLookup(), NewTestMemberships(), NewTestMemberships()).
				UpdatePoolByID(tt.caller.Context(t.Context()), &pool.PoolUpdateInput{ID: tt.id, Body: tt.body})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				if tt.wantDetail != "" {
					assert.Equal(t, tt.wantDetail, detail)
				}
				assert.Nil(t, out)
				assert.Equal(t, stored, repo.Pools[stored.ID])

				return
			}

			require.NoError(t, err)
			after := repo.Pools[stored.ID]
			assert.Equal(t, after.Number, out.Body.Number)
			assert.Equal(t, after.Strip, out.Body.Strip)
			assert.Equal(t, after.StartTime, out.Body.StartTime)
			if tt.body.RefereeID != nil {
				assert.Equal(t, tt.body.RefereeID, out.Body.RefereeID)
				assert.Equal(t, &referee, after.RefereeID)
			}
			if tt.body.Number != nil {
				assert.Equal(t, *tt.body.Number, out.Body.Number)
			}
			if tt.body.Strip != nil {
				assert.Equal(t, tt.body.Strip, out.Body.Strip)
			}
			if tt.body.StartTime != nil {
				assert.Equal(t, tt.body.StartTime, out.Body.StartTime)
			}
		})
	}
}

func TestUpdatePoolByIDUnassignsTheReferee(t *testing.T) {
	t.Parallel()

	startedAt := time.Date(2026, 10, 24, 9, 30, 0, 0, time.UTC)

	tests := []struct {
		name       string
		startedAt  *time.Time
		wantCode   int
		wantDetail string
	}{
		{name: "an empty referee_id unassigns a pool that hasn't started"},
		{
			name:       "a started pool keeps its referee",
			startedAt:  &startedAt,
			wantCode:   http.StatusConflict,
			wantDetail: "a pool that has started keeps a referee; assign another instead",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seededPool(uuid.New())
			stored.RefereeID = ptr(uuid.New())
			stored.StartedAt = tt.startedAt
			repo := NewFakePoolRepository(stored)

			out, err := pool.NewPoolService(repo, NewFakePoolStageLookup(), NewTestMemberships(), NewTestMemberships()).
				UpdatePoolByID(CallerAdmin.Context(t.Context()), &pool.PoolUpdateInput{ID: stored.ID.String(), Body: pool.PoolUpdateBody{RefereeID: ptr("")}})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Equal(t, stored.RefereeID, repo.Pools[stored.ID].RefereeID)
				return
			}
			require.NoError(t, err)
			assert.Nil(t, out.Body.RefereeID)
			assert.Nil(t, repo.Pools[stored.ID].RefereeID)
		})
	}
}

func TestDeletePoolByID(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		started    bool
		unknownID  bool
		badID      bool
		caller     Caller
		wantCode   int
		wantDetail string
	}{
		{name: "deletes an unstarted pool with its bouts"},
		{
			name:       "refuses to delete a started pool",
			started:    true,
			wantCode:   http.StatusConflict,
			wantDetail: "a started pool cannot be deleted",
		},
		{
			name:      "reports an unknown id as not found",
			unknownID: true,
			wantCode:  http.StatusNotFound,
		},
		{
			name:       "rejects a bad id",
			badID:      true,
			wantCode:   http.StatusBadRequest,
			wantDetail: "id must be a valid uuid",
		},
		{
			name:       "refuses a caller who is not signed in",
			caller:     CallerNone,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a caller outside the tournament",
			caller:     CallerStranger,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a referee",
			caller:     CallerReferee,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seededPool(uuid.New())
			if tt.started {
				stored.StartedAt = ptr(time.Now())
			}
			repo := NewFakePoolRepository(stored)
			repo.Bouts = []pool.PoolBout{{ID: uuid.New(), PoolID: stored.ID}}

			id := stored.ID.String()
			switch {
			case tt.unknownID:
				id = uuid.New().String()
			case tt.badID:
				id = "not-a-uuid"
			}

			_, err := pool.NewPoolService(repo, NewFakePoolStageLookup(), NewTestMemberships(), NewTestMemberships()).
				DeletePoolByID(tt.caller.Context(t.Context()), &pool.PoolIDInput{ID: id})

			if tt.wantCode == 0 {
				require.NoError(t, err)
				assert.NotContains(t, repo.Pools, stored.ID)
				assert.Empty(t, repo.Bouts)

				return
			}

			code, detail := apiError(t, err)
			assert.Equal(t, tt.wantCode, code)
			if tt.wantDetail != "" {
				assert.Equal(t, tt.wantDetail, detail)
			}
			assert.Contains(t, repo.Pools, stored.ID)
		})
	}
}

func TestPoolRepositoryFailureIsNotAClientError(t *testing.T) {
	t.Parallel()

	repo := NewFakePoolRepository()
	repo.Err = errors.New("connection refused")

	_, err := pool.NewPoolService(repo, NewFakePoolStageLookup(), NewTestMemberships(), NewTestMemberships()).
		ListPools(t.Context(), &pool.PoolListInput{})

	code, detail := apiError(t, err)
	assert.Equal(t, http.StatusInternalServerError, code)
	assert.Equal(t, "internal server error", detail)
}

func TestStartPool(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		arrange    func(p *pool.Pool, stage *poolstage.PoolStage)
		stageErr   error
		repoErr    error
		caller     Caller
		id         string
		wantCode   int
		wantDetail string
	}{
		{name: "starts a pool with a referee in an active stage"},
		{
			name:       "rejects a bad id",
			id:         "not-a-uuid",
			wantCode:   http.StatusBadRequest,
			wantDetail: "id must be a valid uuid",
		},
		{
			name:     "reports an unknown id as not found",
			id:       uuid.New().String(),
			wantCode: http.StatusNotFound,
		},
		{
			name: "refuses a pool that already started",
			arrange: func(p *pool.Pool, _ *poolstage.PoolStage) {
				p.StartedAt = ptr(time.Now().Add(-time.Hour))
			},
			wantCode:   http.StatusConflict,
			wantDetail: "this pool has already started",
		},
		{
			name:       "refuses a pool without a referee",
			arrange:    func(p *pool.Pool, _ *poolstage.PoolStage) { p.RefereeID = nil },
			wantCode:   http.StatusConflict,
			wantDetail: "a referee must be assigned before the pool can start",
		},
		{
			name:       "refuses an upcoming pool stage",
			arrange:    func(_ *pool.Pool, s *poolstage.PoolStage) { s.Status = poolstage.PoolStageStatusUpcoming },
			wantCode:   http.StatusConflict,
			wantDetail: "pools can only be started in an active pool stage",
		},
		{
			name:       "refuses an ended pool stage",
			arrange:    func(_ *pool.Pool, s *poolstage.PoolStage) { s.Status = poolstage.PoolStageStatusEnded },
			wantCode:   http.StatusConflict,
			wantDetail: "pools can only be started in an active pool stage",
		},
		{
			name:       "reports a pool stage lookup failure as a server error",
			stageErr:   errors.New("connection refused"),
			wantCode:   http.StatusInternalServerError,
			wantDetail: "internal server error",
		},
		{
			name:       "reports a repository failure as a server error",
			repoErr:    errors.New("connection refused"),
			wantCode:   http.StatusInternalServerError,
			wantDetail: "internal server error",
		},
		{
			name:       "refuses a caller who is not signed in",
			caller:     CallerNone,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a caller outside the tournament",
			caller:     CallerStranger,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a referee",
			caller:     CallerReferee,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stage := seededPoolStage()
			stage.Status = poolstage.PoolStageStatusActive
			stored := seededPool(stage.ID)
			stored.RefereeID = ptr(uuid.New())
			if tt.arrange != nil {
				tt.arrange(&stored, &stage)
			}

			repo := NewFakePoolRepository(stored)
			repo.Err = tt.repoErr
			lookup := NewFakePoolStageLookup(stage)
			lookup.Err = tt.stageErr

			id := stored.ID.String()
			if tt.id != "" {
				id = tt.id
			}

			out, err := pool.NewPoolService(repo, lookup, NewTestMemberships(), NewTestMemberships()).StartPool(tt.caller.Context(t.Context()), &pool.PoolIDInput{ID: id})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				if tt.wantDetail != "" {
					assert.Equal(t, tt.wantDetail, detail)
				}
				assert.Nil(t, out)
				assert.Equal(t, stored.StartedAt, repo.Pools[stored.ID].StartedAt)

				return
			}

			require.NoError(t, err)
			require.NotNil(t, out.Body.StartedAt)
			assert.Nil(t, out.Body.CompletedAt)
			assert.Equal(t, repo.Pools[stored.ID].StartedAt, out.Body.StartedAt)
		})
	}
}

func TestEndPool(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		arrange    func(p *pool.Pool)
		openBouts  int64
		repoErr    error
		caller     Caller
		id         string
		wantCode   int
		wantDetail string
	}{
		{name: "ends a started pool whose bouts have all ended"},
		{
			name:       "rejects a bad id",
			id:         "not-a-uuid",
			wantCode:   http.StatusBadRequest,
			wantDetail: "id must be a valid uuid",
		},
		{
			name:     "reports an unknown id as not found",
			id:       uuid.New().String(),
			wantCode: http.StatusNotFound,
		},
		{
			name:       "refuses a pool that never started",
			arrange:    func(p *pool.Pool) { p.StartedAt = nil },
			wantCode:   http.StatusConflict,
			wantDetail: "a pool must start before it can end",
		},
		{
			name: "refuses a pool that already ended",
			arrange: func(p *pool.Pool) {
				p.CompletedAt = ptr(time.Now().Add(-time.Minute))
			},
			wantCode:   http.StatusConflict,
			wantDetail: "this pool has already ended",
		},
		{
			name:       "refuses a pool with bouts still open",
			openBouts:  2,
			wantCode:   http.StatusConflict,
			wantDetail: "every bout in the pool must end before the pool can end",
		},
		{
			name:       "reports a repository failure as a server error",
			repoErr:    errors.New("connection refused"),
			wantCode:   http.StatusInternalServerError,
			wantDetail: "internal server error",
		},
		{
			name:       "refuses a caller who is not signed in",
			caller:     CallerNone,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a caller outside the tournament",
			caller:     CallerStranger,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a referee",
			caller:     CallerReferee,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seededPool(uuid.New())
			stored.StartedAt = ptr(time.Now().Add(-time.Hour))
			if tt.arrange != nil {
				tt.arrange(&stored)
			}

			repo := NewFakePoolRepository(stored)
			repo.OpenBouts[stored.ID] = tt.openBouts
			repo.Err = tt.repoErr

			id := stored.ID.String()
			if tt.id != "" {
				id = tt.id
			}

			out, err := pool.NewPoolService(repo, NewFakePoolStageLookup(), NewTestMemberships(), NewTestMemberships()).
				EndPool(tt.caller.Context(t.Context()), &pool.PoolIDInput{ID: id})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				if tt.wantDetail != "" {
					assert.Equal(t, tt.wantDetail, detail)
				}
				assert.Nil(t, out)
				assert.Equal(t, stored.CompletedAt, repo.Pools[stored.ID].CompletedAt)

				return
			}

			require.NoError(t, err)
			require.NotNil(t, out.Body.CompletedAt)
			assert.Equal(t, stored.StartedAt, out.Body.StartedAt)
			assert.Equal(t, repo.Pools[stored.ID].CompletedAt, out.Body.CompletedAt)
		})
	}
}

func TestGetPoolByID(t *testing.T) {
	t.Parallel()

	stored := seededPool(uuid.New())

	tests := []struct {
		name     string
		hidden   bool
		wantCode int
	}{
		{name: "returns the stored pool"},
		{name: "reports a hidden tournament's pool as not found", hidden: true, wantCode: http.StatusNotFound},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			memberships := NewTestMemberships()
			if tt.hidden {
				memberships.Hidden = map[uuid.UUID]bool{TestTournamentID: true}
			}

			out, err := pool.NewPoolService(NewFakePoolRepository(stored), NewFakePoolStageLookup(), memberships, memberships).
				GetPoolByID(t.Context(), &pool.PoolIDInput{ID: stored.ID.String()})

			if tt.wantCode != 0 {
				code, _ := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)

				return
			}

			require.NoError(t, err)
			assert.Equal(t, stored.ID.String(), out.Body.ID)
		})
	}
}
