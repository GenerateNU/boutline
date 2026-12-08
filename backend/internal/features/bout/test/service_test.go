package test

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"testing"
	"time"

	"boutline/internal/features/bout"
	"boutline/internal/features/directelimination"
	directeliminationtest "boutline/internal/features/directelimination/test"
	"boutline/internal/features/tournament"
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func seededTournament(status tournament.TournamentStatus) tournament.Tournament {
	return tournament.Tournament{
		ID:         uuid.New(),
		Name:       "bracket",
		Visibility: tournament.TournamentVisibilityPrivate,
		Code:       "ABCDEF",
		Status:     status,
		CreatedBy:  uuid.New(),
	}
}

func seededBout(status bout.BoutStatus, tournamentID uuid.UUID) bout.Bout {
	return bout.Bout{
		ID:            uuid.New(),
		TournamentID:  tournamentID,
		RefereeID:     ptr(TestRefereeID),
		PointsToWin:   11,
		Status:        status,
		Competitor1ID: uuid.New(),
		Competitor2ID: uuid.New(),
	}
}

func apiError(t *testing.T, err error) (int, string) {
	t.Helper()

	var model *huma.ErrorModel
	require.ErrorAs(t, err, &model)

	return model.Status, model.Detail
}

// callerCtx is the request context for a caller; the zero id means TestAdminID.
func callerCtx(t *testing.T, noCaller bool, caller uuid.UUID) context.Context {
	t.Helper()

	if noCaller {
		return t.Context()
	}
	if caller == uuid.Nil {
		caller = TestAdminID
	}

	return session.WithUserID(t.Context(), caller)
}

func ptr[T any](v T) *T { return &v }

func tooManyIDs() string {
	ids := make([]string, bout.BoutMaxIDs+1)
	for i := range ids {
		ids[i] = uuid.New().String()
	}

	return strings.Join(ids, ",")
}

func createInput(tournamentID string, refereeID *string, competitor1ID, competitor2ID string, pointsToWin int) *bout.BoutCreateInput {
	return &bout.BoutCreateInput{
		Body: bout.BoutCreateBody{
			TournamentID:  tournamentID,
			RefereeID:     refereeID,
			Competitor1ID: competitor1ID,
			Competitor2ID: competitor2ID,
			PointsToWin:   pointsToWin,
		},
	}
}

func TestCreateBout(t *testing.T) {
	t.Parallel()

	activeTournament := seededTournament(tournament.TournamentStatusActive)
	pendingTournament := seededTournament(tournament.TournamentStatusPending)
	endedTournament := seededTournament(tournament.TournamentStatusEnded)

	referee := uuid.New().String()
	competitor1 := uuid.New().String()
	competitor2 := uuid.New().String()

	samePool := uuid.New()
	otherTournamentPool := uuid.New()
	pools := NewFakePoolLookup(map[uuid.UUID]uuid.UUID{
		samePool:            activeTournament.ID,
		otherTournamentPool: uuid.New(),
	})
	pooledInput := func(poolID string) *bout.BoutCreateInput {
		return &bout.BoutCreateInput{Body: bout.BoutCreateBody{
			TournamentID: activeTournament.ID.String(), PoolID: ptr(poolID),
			Competitor1ID: competitor1, Competitor2ID: competitor2, PointsToWin: 5,
		}}
	}

	tests := []struct {
		name        string
		lookup      *FakeTournamentLookup
		pools       *FakePoolLookup
		input       *bout.BoutCreateInput
		wantCode    int
		wantDetail  string
		wantNoBouts bool
		noCaller    bool
		caller      uuid.UUID // zero means the tournament admin
	}{
		{
			name:   "creates an upcoming bout in an active tournament",
			lookup: NewFakeTournamentLookup(activeTournament),
			input:  createInput(activeTournament.ID.String(), ptr(referee), competitor1, competitor2, 11),
		},
		{
			name:   "creates a bout with no referee assigned yet",
			lookup: NewFakeTournamentLookup(activeTournament),
			input:  createInput(activeTournament.ID.String(), nil, competitor1, competitor2, 11),
		},
		{
			name:        "refuses a request with no caller",
			lookup:      NewFakeTournamentLookup(activeTournament),
			input:       createInput(activeTournament.ID.String(), ptr(referee), competitor1, competitor2, 11),
			noCaller:    true,
			wantCode:    http.StatusForbidden,
			wantDetail:  "this requires the admin role in the tournament",
			wantNoBouts: true,
		},
		{
			name:        "refuses a caller who is not in the tournament",
			lookup:      NewFakeTournamentLookup(activeTournament),
			input:       createInput(activeTournament.ID.String(), ptr(referee), competitor1, competitor2, 11),
			caller:      uuid.New(),
			wantCode:    http.StatusForbidden,
			wantDetail:  "this requires the admin role in the tournament",
			wantNoBouts: true,
		},
		{
			name:        "refuses a referee",
			lookup:      NewFakeTournamentLookup(activeTournament),
			input:       createInput(activeTournament.ID.String(), ptr(referee), competitor1, competitor2, 11),
			caller:      TestRefereeID,
			wantCode:    http.StatusForbidden,
			wantDetail:  "this requires the admin role in the tournament",
			wantNoBouts: true,
		},
		{
			name:   "creates a bout inside a pool of its tournament",
			lookup: NewFakeTournamentLookup(activeTournament),
			pools:  pools,
			input:  pooledInput(samePool.String()),
		},
		{
			name:        "rejects a pool from another tournament",
			lookup:      NewFakeTournamentLookup(activeTournament),
			pools:       pools,
			input:       pooledInput(otherTournamentPool.String()),
			wantCode:    http.StatusBadRequest,
			wantDetail:  "pool_id must reference a pool in the bout's tournament",
			wantNoBouts: true,
		},
		{
			name:        "rejects a pool that does not exist",
			lookup:      NewFakeTournamentLookup(activeTournament),
			pools:       pools,
			input:       pooledInput(uuid.New().String()),
			wantCode:    http.StatusBadRequest,
			wantDetail:  "pool_id must reference an existing pool",
			wantNoBouts: true,
		},
		{
			name:        "reports a pool lookup failure as a server error",
			lookup:      NewFakeTournamentLookup(activeTournament),
			pools:       &FakePoolLookup{Err: errors.New("connection refused")},
			input:       pooledInput(samePool.String()),
			wantCode:    http.StatusInternalServerError,
			wantDetail:  "internal server error",
			wantNoBouts: true,
		},
		{
			name:        "rejects a tournament_id that does not exist",
			lookup:      NewFakeTournamentLookup(),
			input:       createInput(uuid.New().String(), ptr(referee), competitor1, competitor2, 11),
			wantCode:    http.StatusBadRequest,
			wantDetail:  "tournament_id must reference an existing tournament",
			wantNoBouts: true,
		},
		{
			name:        "refuses a pending tournament",
			lookup:      NewFakeTournamentLookup(pendingTournament),
			input:       createInput(pendingTournament.ID.String(), ptr(referee), competitor1, competitor2, 11),
			wantCode:    http.StatusConflict,
			wantDetail:  "bouts can only be created in an active tournament",
			wantNoBouts: true,
		},
		{
			name:        "refuses an ended tournament",
			lookup:      NewFakeTournamentLookup(endedTournament),
			input:       createInput(endedTournament.ID.String(), ptr(referee), competitor1, competitor2, 11),
			wantCode:    http.StatusConflict,
			wantDetail:  "bouts can only be created in an active tournament",
			wantNoBouts: true,
		},
		{
			name:        "rejects identical competitors",
			lookup:      NewFakeTournamentLookup(activeTournament),
			input:       createInput(activeTournament.ID.String(), ptr(referee), competitor1, competitor1, 11),
			wantCode:    http.StatusBadRequest,
			wantDetail:  "competitor_1_id and competitor_2_id must be different",
			wantNoBouts: true,
		},
		{
			name:        "rejects a non-positive points_to_win",
			lookup:      NewFakeTournamentLookup(activeTournament),
			input:       createInput(activeTournament.ID.String(), ptr(referee), competitor1, competitor2, 0),
			wantCode:    http.StatusBadRequest,
			wantDetail:  "points_to_win must be greater than 0",
			wantNoBouts: true,
		},
		{
			name:   "rejects a non-positive time_limit_seconds",
			lookup: NewFakeTournamentLookup(activeTournament),
			input: &bout.BoutCreateInput{Body: bout.BoutCreateBody{
				TournamentID: activeTournament.ID.String(), RefereeID: ptr(referee),
				Competitor1ID: competitor1, Competitor2ID: competitor2,
				PointsToWin: 11, TimeLimitSeconds: ptr(0),
			}},
			wantCode:    http.StatusBadRequest,
			wantDetail:  "time_limit_seconds must be greater than 0",
			wantNoBouts: true,
		},
		{
			name:   "rejects a negative group_number",
			lookup: NewFakeTournamentLookup(activeTournament),
			input: &bout.BoutCreateInput{Body: bout.BoutCreateBody{
				TournamentID: activeTournament.ID.String(), RefereeID: ptr(referee),
				Competitor1ID: competitor1, Competitor2ID: competitor2,
				PointsToWin: 11, GroupNumber: -1,
			}},
			wantCode:    http.StatusBadRequest,
			wantDetail:  "group_number must not be negative",
			wantNoBouts: true,
		},
		{
			name:        "rejects a bad uuid",
			lookup:      NewFakeTournamentLookup(activeTournament),
			input:       createInput("not-a-uuid", ptr(referee), competitor1, competitor2, 11),
			wantCode:    http.StatusBadRequest,
			wantDetail:  "tournament_id must be a valid uuid",
			wantNoBouts: true,
		},
		{
			name:        "rejects a bad pool_id",
			lookup:      NewFakeTournamentLookup(activeTournament),
			input:       pooledInput("not-a-uuid"),
			wantCode:    http.StatusBadRequest,
			wantDetail:  "pool_id must be a valid uuid",
			wantNoBouts: true,
		},
		{
			name:        "reports a tournament lookup failure as a server error",
			lookup:      &FakeTournamentLookup{Err: errors.New("connection refused")},
			input:       createInput(activeTournament.ID.String(), ptr(referee), competitor1, competitor2, 11),
			wantCode:    http.StatusInternalServerError,
			wantDetail:  "internal server error",
			wantNoBouts: true,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			pools := tt.pools
			if pools == nil {
				pools = NewFakePoolLookup(nil)
			}

			repo := NewFakeBoutRepository()
			memberships := staffOf(activeTournament.ID, pendingTournament.ID, endedTournament.ID)
			out, err := bout.NewBoutService(repo, tt.lookup, pools, memberships).
				CreateBout(callerCtx(t, tt.noCaller, tt.caller), tt.input)

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Nil(t, out)
				if tt.wantNoBouts {
					assert.Empty(t, repo.Bouts)
				}

				return
			}

			require.NoError(t, err)
			assert.Equal(t, bout.BoutStatusUpcoming, out.Body.Status)
			assert.Equal(t, tt.input.Body.PoolID, out.Body.PoolID)
			assert.Len(t, repo.Bouts, 1)
		})
	}
}

func TestListBouts(t *testing.T) {
	t.Parallel()

	tournamentID := uuid.New()
	otherTournamentID := uuid.New()
	poolID := uuid.New()

	pooled := seededBout(bout.BoutStatusUpcoming, tournamentID)
	pooled.PoolID = &poolID

	mixed := []bout.Bout{
		pooled,
		seededBout(bout.BoutStatusActive, tournamentID),
		seededBout(bout.BoutStatusUpcoming, otherTournamentID),
	}

	tests := []struct {
		name      string
		seed      []bout.Bout
		input     *bout.BoutListInput
		wantTotal int64
		wantLimit int
		wantCode  int
	}{
		{
			name:      "filters by tournament_id",
			seed:      mixed,
			input:     &bout.BoutListInput{TournamentID: tournamentID.String()},
			wantTotal: 2,
			wantLimit: bout.BoutDefaultPageSize,
		},
		{
			name:      "filters by pool_id",
			seed:      mixed,
			input:     &bout.BoutListInput{PoolID: poolID.String()},
			wantTotal: 1,
			wantLimit: bout.BoutDefaultPageSize,
		},
		{
			name:      "filters by status",
			seed:      mixed,
			input:     &bout.BoutListInput{Status: bout.BoutStatusActive},
			wantTotal: 1,
			wantLimit: bout.BoutDefaultPageSize,
		},
		{
			name:      "clamps a limit above the maximum",
			seed:      mixed,
			input:     &bout.BoutListInput{Limit: 500},
			wantTotal: 3,
			wantLimit: bout.BoutMaxPageSize,
		},
		{
			name:     "rejects an unknown status",
			seed:     mixed,
			input:    &bout.BoutListInput{Status: bout.BoutStatus("nope")},
			wantCode: http.StatusBadRequest,
		},
		{
			name:     "rejects a bad tournament_id",
			seed:     mixed,
			input:    &bout.BoutListInput{TournamentID: "not-a-uuid"},
			wantCode: http.StatusBadRequest,
		},
		{
			name:     "rejects a bad pool_id",
			seed:     mixed,
			input:    &bout.BoutListInput{PoolID: "not-a-uuid"},
			wantCode: http.StatusBadRequest,
		},
		{
			name:      "filters to just the named ids",
			seed:      mixed,
			input:     &bout.BoutListInput{IDs: mixed[0].ID.String() + "," + mixed[1].ID.String()},
			wantTotal: 2,
			wantLimit: bout.BoutDefaultPageSize,
		},
		{
			name:      "combines ids with tournament_id",
			seed:      mixed,
			input:     &bout.BoutListInput{IDs: mixed[0].ID.String() + "," + mixed[2].ID.String(), TournamentID: tournamentID.String()},
			wantTotal: 1,
			wantLimit: bout.BoutDefaultPageSize,
		},
		{
			name:      "combines ids with status",
			seed:      mixed,
			input:     &bout.BoutListInput{IDs: mixed[0].ID.String() + "," + mixed[1].ID.String(), Status: bout.BoutStatusActive},
			wantTotal: 1,
			wantLimit: bout.BoutDefaultPageSize,
		},
		{
			name:      "an empty ids string returns everything unchanged",
			seed:      mixed,
			input:     &bout.BoutListInput{IDs: ""},
			wantTotal: 3,
			wantLimit: bout.BoutDefaultPageSize,
		},
		{
			name:     "rejects an invalid id in ids",
			seed:     mixed,
			input:    &bout.BoutListInput{IDs: "not-a-uuid"},
			wantCode: http.StatusBadRequest,
		},
		{
			name:     "rejects more than the max number of ids",
			seed:     mixed,
			input:    &bout.BoutListInput{IDs: tooManyIDs()},
			wantCode: http.StatusBadRequest,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			out, err := bout.NewBoutService(NewFakeBoutRepository(tt.seed...), NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf()).
				ListBouts(t.Context(), tt.input)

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

func TestUpdateBoutByID(t *testing.T) {
	t.Parallel()

	t.Run("edits an upcoming bout", func(t *testing.T) {
		t.Parallel()

		stored := seededBout(bout.BoutStatusUpcoming, uuid.New())
		repo := NewFakeBoutRepository(stored)

		out, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).UpdateBoutByID(session.WithUserID(t.Context(), TestAdminID),
			&bout.BoutUpdateInput{ID: stored.ID.String(), Body: bout.BoutUpdateBody{
				PointsToWin: ptr(21),
			}})

		require.NoError(t, err)
		assert.Equal(t, 21, out.Body.PointsToWin)
		assert.Equal(t, 21, repo.Bouts[stored.ID].PointsToWin)
	})

	t.Run("refuses callers who are not tournament admins", func(t *testing.T) {
		t.Parallel()

		tests := []struct {
			name     string
			noCaller bool
			caller   uuid.UUID
		}{
			{name: "no caller", noCaller: true},
			{name: "not a member", caller: uuid.New()},
			{name: "referee", caller: TestRefereeID},
		}

		for _, tt := range tests {
			t.Run(tt.name, func(t *testing.T) {
				t.Parallel()

				stored := seededBout(bout.BoutStatusUpcoming, uuid.New())
				repo := NewFakeBoutRepository(stored)

				_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).
					UpdateBoutByID(callerCtx(t, tt.noCaller, tt.caller),
						&bout.BoutUpdateInput{ID: stored.ID.String(), Body: bout.BoutUpdateBody{PointsToWin: ptr(21)}})

				code, detail := apiError(t, err)
				assert.Equal(t, http.StatusForbidden, code)
				assert.Equal(t, "this requires the admin role in the tournament", detail)
				assert.Equal(t, stored.PointsToWin, repo.Bouts[stored.ID].PointsToWin)
			})
		}
	})

	t.Run("refuses to edit an active bout", func(t *testing.T) {
		t.Parallel()

		stored := seededBout(bout.BoutStatusActive, uuid.New())
		repo := NewFakeBoutRepository(stored)

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).UpdateBoutByID(session.WithUserID(t.Context(), TestAdminID),
			&bout.BoutUpdateInput{ID: stored.ID.String(), Body: bout.BoutUpdateBody{PointsToWin: ptr(21)}})

		code, detail := apiError(t, err)
		assert.Equal(t, http.StatusConflict, code)
		assert.Equal(t, "only an upcoming bout can be edited", detail)
	})

	t.Run("refuses to edit an ended bout", func(t *testing.T) {
		t.Parallel()

		stored := seededBout(bout.BoutStatusEnded, uuid.New())
		repo := NewFakeBoutRepository(stored)

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).UpdateBoutByID(session.WithUserID(t.Context(), TestAdminID),
			&bout.BoutUpdateInput{ID: stored.ID.String(), Body: bout.BoutUpdateBody{PointsToWin: ptr(21)}})

		code, detail := apiError(t, err)
		assert.Equal(t, http.StatusConflict, code)
		assert.Equal(t, "only an upcoming bout can be edited", detail)
	})

	t.Run("refuses an empty patch", func(t *testing.T) {
		t.Parallel()

		stored := seededBout(bout.BoutStatusUpcoming, uuid.New())
		repo := NewFakeBoutRepository(stored)

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).UpdateBoutByID(session.WithUserID(t.Context(), TestAdminID),
			&bout.BoutUpdateInput{ID: stored.ID.String(), Body: bout.BoutUpdateBody{}})

		code, detail := apiError(t, err)
		assert.Equal(t, http.StatusBadRequest, code)
		assert.Equal(t, "provide at least one field to update", detail)
	})

	t.Run("rejects a single competitor equal to the other stored competitor", func(t *testing.T) {
		t.Parallel()

		stored := seededBout(bout.BoutStatusUpcoming, uuid.New())
		repo := NewFakeBoutRepository(stored)

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).UpdateBoutByID(session.WithUserID(t.Context(), TestAdminID),
			&bout.BoutUpdateInput{ID: stored.ID.String(), Body: bout.BoutUpdateBody{
				Competitor1ID: ptr(stored.Competitor2ID.String()),
			}})

		code, detail := apiError(t, err)
		assert.Equal(t, http.StatusBadRequest, code)
		assert.Equal(t, "competitor_1_id and competitor_2_id must be different", detail)
	})

	t.Run("competitor changes on a tableau bout", func(t *testing.T) {
		t.Parallel()

		replacement := uuid.NewString()
		tests := []struct {
			name       string
			tableau    bool
			body       bout.BoutUpdateBody
			wantStatus int
		}{
			{"first competitor is refused", true, bout.BoutUpdateBody{Competitor1ID: &replacement}, http.StatusConflict},
			{"second competitor is refused", true, bout.BoutUpdateBody{Competitor2ID: &replacement}, http.StatusConflict},
			{"both competitors are refused", true, bout.BoutUpdateBody{Competitor1ID: &replacement, Competitor2ID: ptr(uuid.NewString())}, http.StatusConflict},
			{"other fields are still editable", true, bout.BoutUpdateBody{PointsToWin: ptr(21)}, http.StatusOK},
			{"a non-tableau bout can change competitors", false, bout.BoutUpdateBody{Competitor1ID: &replacement}, http.StatusOK},
		}

		for _, tt := range tests {
			t.Run(tt.name, func(t *testing.T) {
				t.Parallel()

				stored := seededBout(bout.BoutStatusUpcoming, uuid.New())
				if tt.tableau {
					stored.DirectEliminationID = ptr(uuid.New())
				}
				repo := NewFakeBoutRepository(stored)

				_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).UpdateBoutByID(session.WithUserID(t.Context(), TestAdminID),
					&bout.BoutUpdateInput{ID: stored.ID.String(), Body: tt.body})

				if tt.wantStatus == http.StatusOK {
					require.NoError(t, err)
					return
				}
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantStatus, code)
				assert.Equal(t, "competitors of a tableau bout cannot be changed", detail)
				assert.Equal(t, stored.Competitor1ID, repo.Bouts[stored.ID].Competitor1ID)
			})
		}
	})

	t.Run("reports an unknown id as not found", func(t *testing.T) {
		t.Parallel()

		repo := NewFakeBoutRepository()

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf()).UpdateBoutByID(session.WithUserID(t.Context(), TestAdminID),
			&bout.BoutUpdateInput{ID: uuid.New().String(), Body: bout.BoutUpdateBody{PointsToWin: ptr(21)}})

		code, _ := apiError(t, err)
		assert.Equal(t, http.StatusNotFound, code)
	})
}

func TestStartBout(t *testing.T) {
	t.Parallel()

	t.Run("moves an upcoming bout to active and records the start time", func(t *testing.T) {
		t.Parallel()

		activeTournament := seededTournament(tournament.TournamentStatusActive)
		stored := seededBout(bout.BoutStatusUpcoming, activeTournament.ID)
		stored.StartTime = ptr(time.Date(2026, 10, 1, 14, 0, 0, 0, time.UTC))
		repo := NewFakeBoutRepository(stored)

		out, err := bout.NewBoutService(repo, NewFakeTournamentLookup(activeTournament), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).
			StartBout(session.WithUserID(t.Context(), TestRefereeID), &bout.BoutIDInput{ID: stored.ID.String()})

		require.NoError(t, err)
		assert.Equal(t, bout.BoutStatusActive, out.Body.Status)
		require.NotNil(t, out.Body.StartedAt)
		assert.WithinDuration(t, time.Now().UTC(), *out.Body.StartedAt, time.Minute)
		assert.Equal(t, stored.StartTime, out.Body.StartTime, "the scheduled start is kept")
	})

	t.Run("refuses to start a bout with no referee assigned", func(t *testing.T) {
		t.Parallel()

		activeTournament := seededTournament(tournament.TournamentStatusActive)
		stored := seededBout(bout.BoutStatusUpcoming, activeTournament.ID)
		stored.RefereeID = nil
		repo := NewFakeBoutRepository(stored)

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(activeTournament), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).
			StartBout(session.WithUserID(t.Context(), TestRefereeID), &bout.BoutIDInput{ID: stored.ID.String()})

		code, detail := apiError(t, err)
		assert.Equal(t, http.StatusConflict, code)
		assert.Equal(t, "a referee must be assigned to the bout first", detail)
		assert.Equal(t, bout.BoutStatusUpcoming, repo.Bouts[stored.ID].Status)
	})

	t.Run("refuses to start a bout in a pending tournament", func(t *testing.T) {
		t.Parallel()

		pendingTournament := seededTournament(tournament.TournamentStatusPending)
		stored := seededBout(bout.BoutStatusUpcoming, pendingTournament.ID)
		repo := NewFakeBoutRepository(stored)

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(pendingTournament), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).
			StartBout(session.WithUserID(t.Context(), TestRefereeID), &bout.BoutIDInput{ID: stored.ID.String()})

		code, detail := apiError(t, err)
		assert.Equal(t, http.StatusConflict, code)
		assert.Equal(t, "bouts can only be started in an active tournament", detail)
	})

	t.Run("refuses to start a bout in an ended tournament", func(t *testing.T) {
		t.Parallel()

		endedTournament := seededTournament(tournament.TournamentStatusEnded)
		stored := seededBout(bout.BoutStatusUpcoming, endedTournament.ID)
		repo := NewFakeBoutRepository(stored)

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(endedTournament), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).
			StartBout(session.WithUserID(t.Context(), TestRefereeID), &bout.BoutIDInput{ID: stored.ID.String()})

		code, detail := apiError(t, err)
		assert.Equal(t, http.StatusConflict, code)
		assert.Equal(t, "bouts can only be started in an active tournament", detail)
	})

	t.Run("refuses to start a bout that is already active", func(t *testing.T) {
		t.Parallel()

		activeTournament := seededTournament(tournament.TournamentStatusActive)
		stored := seededBout(bout.BoutStatusActive, activeTournament.ID)
		repo := NewFakeBoutRepository(stored)

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(activeTournament), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).
			StartBout(session.WithUserID(t.Context(), TestRefereeID), &bout.BoutIDInput{ID: stored.ID.String()})

		code, detail := apiError(t, err)
		assert.Equal(t, http.StatusConflict, code)
		assert.Equal(t, "only an upcoming bout can be started", detail)
	})

	t.Run("reports an unknown id as not found", func(t *testing.T) {
		t.Parallel()

		repo := NewFakeBoutRepository()

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf()).
			StartBout(session.WithUserID(t.Context(), TestRefereeID), &bout.BoutIDInput{ID: uuid.New().String()})

		code, _ := apiError(t, err)
		assert.Equal(t, http.StatusNotFound, code)
	})
}

func TestClaimBout(t *testing.T) {
	t.Parallel()

	const (
		roleDetail     = "this requires the referee role in the tournament"
		conflictDetail = "only an upcoming bout with no other referee can be claimed"
	)
	activeTournament := seededTournament(tournament.TournamentStatusActive)
	tests := []struct {
		name       string
		status     bout.BoutStatus
		assigned   *uuid.UUID // the bout's referee before the claim
		noCaller   bool
		caller     uuid.UUID // the zero id means TestAdminID
		unknownID  bool
		wantCode   int // 0 means allowed
		wantDetail string
	}{
		{name: "a referee claims an unassigned bout", status: bout.BoutStatusUpcoming, caller: TestRefereeID},
		{
			name: "a referee re-claims their own bout", status: bout.BoutStatusUpcoming,
			assigned: &TestRefereeID, caller: TestRefereeID,
		},
		{name: "an admin claims an unassigned bout", status: bout.BoutStatusUpcoming},
		{
			name: "a bout assigned to another referee", status: bout.BoutStatusUpcoming,
			assigned: &TestOtherRefereeID, caller: TestRefereeID,
			wantCode: http.StatusConflict, wantDetail: conflictDetail,
		},
		{
			name: "an active bout", status: bout.BoutStatusActive, caller: TestRefereeID,
			wantCode: http.StatusConflict, wantDetail: conflictDetail,
		},
		{
			name: "an ended bout", status: bout.BoutStatusEnded, caller: TestRefereeID,
			wantCode: http.StatusConflict, wantDetail: conflictDetail,
		},
		{
			name: "a non-member", status: bout.BoutStatusUpcoming, caller: uuid.New(),
			wantCode: http.StatusForbidden, wantDetail: roleDetail,
		},
		{
			name: "no caller", status: bout.BoutStatusUpcoming, noCaller: true,
			wantCode: http.StatusForbidden, wantDetail: roleDetail,
		},
		{name: "an unknown id", status: bout.BoutStatusUpcoming, unknownID: true, caller: TestRefereeID, wantCode: http.StatusNotFound},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seededBout(tt.status, activeTournament.ID)
			stored.RefereeID = tt.assigned
			repo := NewFakeBoutRepository(stored)
			service := bout.NewBoutService(repo, NewFakeTournamentLookup(activeTournament), NewFakePoolLookup(nil), staffOf(activeTournament.ID))
			id := stored.ID.String()
			if tt.unknownID {
				id = uuid.NewString()
			}

			out, err := service.ClaimBout(callerCtx(t, tt.noCaller, tt.caller), &bout.BoutIDInput{ID: id})

			if tt.wantCode == 0 {
				want := tt.caller
				if want == uuid.Nil {
					want = TestAdminID
				}
				require.NoError(t, err)
				require.NotNil(t, out.Body.RefereeID)
				assert.Equal(t, want.String(), *out.Body.RefereeID)
				assert.Equal(t, &want, repo.Bouts[stored.ID].RefereeID)
				return
			}

			code, detail := apiError(t, err)
			assert.Equal(t, tt.wantCode, code)
			if tt.wantDetail != "" {
				assert.Equal(t, tt.wantDetail, detail)
			}
			assert.Equal(t, tt.assigned, repo.Bouts[stored.ID].RefereeID, "the stored referee is unchanged")
		})
	}
}

func TestEndBout(t *testing.T) {
	t.Parallel()

	t.Run("moves an active bout to end", func(t *testing.T) {
		t.Parallel()

		stored := seededBout(bout.BoutStatusActive, uuid.New())
		repo := NewFakeBoutRepository(stored)

		out, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).
			EndBout(session.WithUserID(t.Context(), TestRefereeID), &bout.BoutIDInput{ID: stored.ID.String()})

		require.NoError(t, err)
		assert.Equal(t, bout.BoutStatusEnded, out.Body.Status)
		require.NotNil(t, out.Body.CompletedAt)
		assert.WithinDuration(t, time.Now().UTC(), *out.Body.CompletedAt, time.Minute)
	})

	t.Run("refuses to end an upcoming bout", func(t *testing.T) {
		t.Parallel()

		stored := seededBout(bout.BoutStatusUpcoming, uuid.New())
		repo := NewFakeBoutRepository(stored)

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).
			EndBout(session.WithUserID(t.Context(), TestRefereeID), &bout.BoutIDInput{ID: stored.ID.String()})

		code, detail := apiError(t, err)
		assert.Equal(t, http.StatusConflict, code)
		assert.Equal(t, "only an active bout can be ended", detail)
	})

	t.Run("advances a tableau bout through its direct elimination", func(t *testing.T) {
		t.Parallel()

		tests := []struct {
			name       string
			status     directelimination.DirectEliminationStatus
			score      [2]int
			wantDetail string
			wantSeated int
		}{
			{name: "a decided semifinal seats the final", status: directelimination.DirectEliminationStatusActive,
				score: [2]int{15, 9}, wantSeated: 1},
			{name: "a tied bout can't end", status: directelimination.DirectEliminationStatusActive,
				score: [2]int{9, 9}, wantDetail: "a tableau bout can't end tied; start overtime first"},
			{name: "a bout of an ended direct elimination can't end", status: directelimination.DirectEliminationStatusEnded,
				score: [2]int{15, 9}, wantDetail: "the direct elimination has already ended"},
		}

		for _, tt := range tests {
			t.Run(tt.name, func(t *testing.T) {
				t.Parallel()

				stored := seededBout(bout.BoutStatusActive, uuid.New())
				sibling := uuid.New()
				repo := NewFakeBoutRepository(stored)
				repo.Tableau = &directeliminationtest.FakeAdvanceRepository{
					Placement: &directelimination.TableauPlacement{
						Tableau:   directelimination.LockedTableau{ID: uuid.New(), Status: tt.status},
						RoundSize: 4,
						Slot:      1,
					},
					Feeders: []directelimination.FeederBout{
						{Slot: 1, Status: "ended", Competitor1ID: stored.Competitor1ID, Competitor2ID: stored.Competitor2ID,
							Competitor1Score: tt.score[0], Competitor2Score: tt.score[1]},
						{Slot: 2, Status: "ended", Competitor1ID: sibling, Competitor2ID: uuid.New(), Competitor1Score: 15},
					},
					Seeds: []uuid.UUID{uuid.New(), uuid.New(), uuid.New(), uuid.New()},
				}

				_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).
					EndBout(session.WithUserID(t.Context(), TestRefereeID), &bout.BoutIDInput{ID: stored.ID.String()})

				assert.Len(t, repo.Tableau.Seated, tt.wantSeated)
				if tt.wantDetail != "" {
					code, detail := apiError(t, err)
					assert.Equal(t, http.StatusConflict, code)
					assert.Equal(t, tt.wantDetail, detail)
					assert.Equal(t, bout.BoutStatusActive, repo.Bouts[stored.ID].Status)

					return
				}

				require.NoError(t, err)
				assert.Equal(t, bout.BoutStatusEnded, repo.Bouts[stored.ID].Status)
				assert.Equal(t, []uuid.UUID{stored.Competitor1ID, sibling},
					[]uuid.UUID{repo.Tableau.Seated[0].Competitor1ID, repo.Tableau.Seated[0].Competitor2ID})
			})
		}
	})

	t.Run("reports an unknown id as not found", func(t *testing.T) {
		t.Parallel()

		repo := NewFakeBoutRepository()

		_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf()).
			EndBout(session.WithUserID(t.Context(), TestRefereeID), &bout.BoutIDInput{ID: uuid.New().String()})

		code, _ := apiError(t, err)
		assert.Equal(t, http.StatusNotFound, code)
	})
}

func TestStartAndEndRequireTheAssignedReferee(t *testing.T) {
	t.Parallel()

	const (
		roleDetail        = "this requires the referee role in the tournament"
		notAssignedDetail = "only the bout's assigned referee can start, score or end it"
	)
	activeTournament := seededTournament(tournament.TournamentStatusActive)
	outsider := uuid.New()
	tests := []struct {
		name       string
		noCaller   bool
		caller     uuid.UUID
		assigned   *uuid.UUID // the bout's referee; nil means none is assigned
		wantCode   int        // 0 means allowed
		wantDetail string
	}{
		{name: "the assigned referee", caller: TestRefereeID, assigned: &TestRefereeID},
		{name: "an admin assigned as the referee", caller: TestAdminID, assigned: &TestAdminID},
		{
			name: "an admin who is not the bout's referee", caller: TestAdminID, assigned: &TestRefereeID,
			wantCode: http.StatusForbidden, wantDetail: notAssignedDetail,
		},
		{
			name: "another referee of the tournament", caller: TestOtherRefereeID, assigned: &TestRefereeID,
			wantCode: http.StatusForbidden, wantDetail: notAssignedDetail,
		},
		{
			name: "an assigned referee outside the tournament's staff", caller: outsider, assigned: &outsider,
			wantCode: http.StatusForbidden, wantDetail: roleDetail,
		},
		{
			name: "no caller", noCaller: true, assigned: &TestRefereeID,
			wantCode: http.StatusForbidden, wantDetail: roleDetail,
		},
		{
			name: "a referee when no one is assigned", caller: TestRefereeID,
			wantCode: http.StatusConflict, wantDetail: "a referee must be assigned to the bout first",
		},
	}

	transitions := []struct {
		name     string
		from, to bout.BoutStatus
		call     func(bout.BoutService, context.Context, *bout.BoutIDInput) (*bout.BoutOutput, error)
	}{
		{"start", bout.BoutStatusUpcoming, bout.BoutStatusActive, bout.BoutService.StartBout},
		{"end", bout.BoutStatusActive, bout.BoutStatusEnded, bout.BoutService.EndBout},
	}

	for _, transition := range transitions {
		for _, tt := range tests {
			t.Run(transition.name+" by "+tt.name, func(t *testing.T) {
				t.Parallel()

				stored := seededBout(transition.from, activeTournament.ID)
				stored.RefereeID = tt.assigned
				repo := NewFakeBoutRepository(stored)
				service := bout.NewBoutService(repo, NewFakeTournamentLookup(activeTournament), NewFakePoolLookup(nil), staffOf(activeTournament.ID))

				out, err := transition.call(service, callerCtx(t, tt.noCaller, tt.caller), &bout.BoutIDInput{ID: stored.ID.String()})

				if tt.wantCode == 0 {
					require.NoError(t, err)
					assert.Equal(t, transition.to, out.Body.Status)
					return
				}

				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Equal(t, transition.from, repo.Bouts[stored.ID].Status)
			})
		}
	}
}

func TestDeleteBoutByID(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		status     bout.BoutStatus
		tableau    bool
		unknownID  bool
		noCaller   bool
		caller     uuid.UUID // zero means the tournament admin
		wantCode   int
		wantDetail string
	}{
		{name: "deletes an upcoming bout", status: bout.BoutStatusUpcoming},
		{name: "deletes an ended bout", status: bout.BoutStatusEnded},
		{
			name:       "refuses to delete an upcoming tableau bout",
			status:     bout.BoutStatusUpcoming,
			tableau:    true,
			wantCode:   http.StatusConflict,
			wantDetail: "a tableau bout can't be deleted",
		},
		{
			name:       "refuses to delete an ended tableau bout",
			status:     bout.BoutStatusEnded,
			tableau:    true,
			wantCode:   http.StatusConflict,
			wantDetail: "a tableau bout can't be deleted",
		},
		{
			name:       "refuses to delete an active bout",
			status:     bout.BoutStatusActive,
			wantCode:   http.StatusConflict,
			wantDetail: "an active bout cannot be deleted",
		},
		{
			name:      "reports an unknown id as not found",
			status:    bout.BoutStatusUpcoming,
			unknownID: true,
			wantCode:  http.StatusNotFound,
		},
		{
			name:       "refuses a request with no caller",
			status:     bout.BoutStatusUpcoming,
			noCaller:   true,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a caller who is not in the tournament",
			status:     bout.BoutStatusUpcoming,
			caller:     uuid.New(),
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
		{
			name:       "refuses a referee",
			status:     bout.BoutStatusUpcoming,
			caller:     TestRefereeID,
			wantCode:   http.StatusForbidden,
			wantDetail: "this requires the admin role in the tournament",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seededBout(tt.status, uuid.New())
			if tt.tableau {
				stored.DirectEliminationID = ptr(uuid.New())
			}
			repo := NewFakeBoutRepository(stored)
			id := stored.ID
			if tt.unknownID {
				id = uuid.New()
			}

			_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID)).
				DeleteBoutByID(callerCtx(t, tt.noCaller, tt.caller), &bout.BoutIDInput{ID: id.String()})

			if tt.wantCode == 0 {
				require.NoError(t, err)
				assert.NotContains(t, repo.Bouts, stored.ID)
				return
			}

			code, detail := apiError(t, err)
			assert.Equal(t, tt.wantCode, code)
			if tt.wantDetail != "" {
				assert.Equal(t, tt.wantDetail, detail)
			}
			assert.Contains(t, repo.Bouts, stored.ID)
		})
	}
}

func TestMoveReferee(t *testing.T) {
	t.Parallel()

	const conflictDetail = "only an upcoming bout, or a pool that hasn't started, can lose its referee or take this one"
	activeTournament := seededTournament(tournament.TournamentStatusActive)
	poolID, otherTournamentPool := uuid.New(), uuid.New()
	tests := []struct {
		name         string
		caller       uuid.UUID // the zero id means TestAdminID
		user         uuid.UUID // the zero id means TestRefereeID
		fromPool     bool      // move off the whole pool rather than the held bout
		fromTableau  bool      // the held bout is in no pool, so from has no pool_id
		heldOutside  bool      // the held bout is in another tournament
		toPool       uuid.UUID // the zero id means the target bout
		targetStatus bout.BoutStatus
		wantCode     int // 0 means moved
		wantDetail   string
	}{
		{name: "from a bout to another bout"},
		{name: "from a pool to a bout of it", fromPool: true},
		{name: "from a bout to a whole pool", toPool: poolID},
		{name: "from a tableau bout to a pool bout", fromTableau: true},
		{
			name: "a referee caller", caller: TestRefereeID,
			wantCode: http.StatusForbidden, wantDetail: "this requires the admin role in the tournament",
		},
		{
			name: "an admin, not a referee, as the user", user: TestAdminID,
			wantCode: http.StatusBadRequest, wantDetail: "user_id is not a referee of this tournament",
		},
		{
			name: "a pool of another tournament", toPool: otherTournamentPool,
			wantCode: http.StatusBadRequest, wantDetail: "pool_id is not a pool of this tournament",
		},
		{name: "a bout of another tournament isn't cleared", heldOutside: true},
		{
			name: "a target bout that started", targetStatus: bout.BoutStatusActive,
			wantCode: http.StatusConflict, wantDetail: conflictDetail,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			user := tt.user
			if user == uuid.Nil {
				user = TestRefereeID
			}
			heldTournament := activeTournament.ID
			if tt.heldOutside {
				heldTournament = uuid.New()
			}
			held := seededBout(bout.BoutStatusUpcoming, heldTournament)
			held.RefereeID = &user
			targetStatus := tt.targetStatus
			if targetStatus == "" {
				targetStatus = bout.BoutStatusUpcoming
			}
			target := seededBout(targetStatus, activeTournament.ID)
			target.RefereeID = nil
			repo := NewFakeBoutRepository(held, target)
			repo.PoolReferees = map[uuid.UUID]uuid.UUID{poolID: user}
			pools := NewFakePoolLookup(map[uuid.UUID]uuid.UUID{poolID: activeTournament.ID, otherTournamentPool: uuid.New()})
			service := bout.NewBoutService(repo, NewFakeTournamentLookup(activeTournament), pools, staffOf(activeTournament.ID))

			from := &bout.RefereePlaceBody{PoolID: ptr(poolID.String()), BoutID: ptr(held.ID.String())}
			if tt.fromPool {
				from.BoutID = nil
			}
			if tt.fromTableau {
				from.PoolID = nil
			}
			to := bout.RefereePlaceBody{PoolID: ptr(poolID.String()), BoutID: ptr(target.ID.String())}
			if tt.toPool != uuid.Nil {
				to = bout.RefereePlaceBody{PoolID: ptr(tt.toPool.String())}
			}

			_, err := service.MoveReferee(callerCtx(t, false, tt.caller), &bout.RefereeMoveInput{
				TournamentID: activeTournament.ID.String(),
				UserID:       user.String(),
				Body:         bout.RefereeMoveBody{From: from, To: to},
			})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Equal(t, &user, repo.Bouts[held.ID].RefereeID, "what they held is unchanged")
				assert.Nil(t, repo.Bouts[target.ID].RefereeID, "the target is unchanged")
				return
			}
			require.NoError(t, err)
			if tt.toPool != uuid.Nil {
				assert.Equal(t, user, repo.PoolReferees[tt.toPool])
				assert.Nil(t, repo.Bouts[held.ID].RefereeID)
				return
			}
			assert.Equal(t, &user, repo.Bouts[target.ID].RefereeID)
			if tt.fromPool {
				assert.NotContains(t, repo.PoolReferees, poolID)
				return
			}
			if tt.heldOutside {
				assert.Equal(t, &user, repo.Bouts[held.ID].RefereeID)
				return
			}
			assert.Nil(t, repo.Bouts[held.ID].RefereeID)
		})
	}
}

func TestBoutRepositoryFailureIsNotAClientError(t *testing.T) {
	t.Parallel()

	repo := NewFakeBoutRepository()
	repo.Err = errors.New("connection refused")

	_, err := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf()).
		ListBouts(t.Context(), &bout.BoutListInput{})

	code, detail := apiError(t, err)
	assert.Equal(t, http.StatusInternalServerError, code)
	assert.Equal(t, "internal server error", detail)
}
