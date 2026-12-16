package test

import (
	"context"
	"net/http"
	"testing"

	"boutline/internal/features/competitor"
	"boutline/internal/session"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const batchPath = "/api/v1/competitors/"

func idStrings(ids ...uuid.UUID) []string {
	out := make([]string, 0, len(ids))
	for _, id := range ids {
		out = append(out, id.String())
	}
	return out
}

func callerCtx(t *testing.T, caller uuid.UUID) context.Context {
	t.Helper()
	return session.WithUserID(t.Context(), caller)
}

func failedByID(failed []competitor.CompetitorIDFailure) map[string]string {
	out := make(map[string]string, len(failed))
	for _, f := range failed {
		out[f.ID] = f.Message
	}
	return out
}

func TestCheckInCompetitors(t *testing.T) {
	t.Parallel()
	inTournament := seeded("Lee", "Kiefer", competitor.RatingA, "")
	alsoIn := seeded("Mariel", "Zagunis", competitor.RatingA, "")
	elsewhere := seeded("Ibtihaj", "Muhammad", competitor.RatingA, "")
	elsewhere.TournamentID = uuid.New()
	unknown := uuid.New()

	tests := []struct {
		name          string
		caller        uuid.UUID
		ids           []uuid.UUID
		checkedIn     bool
		wantStatus    int
		wantSucceeded []uuid.UUID
		wantFailed    map[string]string
		wantChecked   map[uuid.UUID]bool
	}{
		{
			name: "checks in every found id", caller: TestAdminID, checkedIn: true,
			ids: []uuid.UUID{inTournament.ID, alsoIn.ID}, wantSucceeded: []uuid.UUID{inTournament.ID, alsoIn.ID},
			wantFailed:  map[string]string{},
			wantChecked: map[uuid.UUID]bool{inTournament.ID: true, alsoIn.ID: true},
		},
		{
			name: "clears check-in", caller: TestAdminID, checkedIn: false,
			ids: []uuid.UUID{inTournament.ID}, wantSucceeded: []uuid.UUID{inTournament.ID},
			wantFailed:  map[string]string{},
			wantChecked: map[uuid.UUID]bool{inTournament.ID: false},
		},
		{
			name: "applies found ids and reports unknown and foreign ones", caller: TestAdminID, checkedIn: true,
			ids: []uuid.UUID{inTournament.ID, unknown, elsewhere.ID}, wantSucceeded: []uuid.UUID{inTournament.ID},
			wantFailed:  map[string]string{unknown.String(): "competitor not found", elsewhere.ID.String(): "competitor not found"},
			wantChecked: map[uuid.UUID]bool{inTournament.ID: true, elsewhere.ID: false},
		},
		{
			name: "referee is refused", caller: TestRefereeID, checkedIn: true, ids: []uuid.UUID{inTournament.ID},
			wantStatus: http.StatusForbidden, wantChecked: map[uuid.UUID]bool{inTournament.ID: false},
		},
		{
			name: "admin of another tournament is refused", caller: TestOtherAdminID, checkedIn: true,
			ids: []uuid.UUID{inTournament.ID}, wantStatus: http.StatusForbidden,
			wantChecked: map[uuid.UUID]bool{inTournament.ID: false},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			repo := NewFakeCompetitorRepository(inTournament, alsoIn, elsewhere)

			out, err := NewTestService(repo).CheckInCompetitors(callerCtx(t, tt.caller), &competitor.CompetitorCheckInBatchInput{
				Body: competitor.CompetitorCheckInBatchBody{
					TournamentID: TestTournamentID.String(), IDs: idStrings(tt.ids...), CheckedIn: tt.checkedIn,
				},
			})

			if tt.wantStatus != 0 {
				code, _ := apiError(t, err)
				assert.Equal(t, tt.wantStatus, code)
			} else {
				require.NoError(t, err)
				assert.Equal(t, idStrings(tt.wantSucceeded...), out.Body.Succeeded)
				assert.Equal(t, tt.wantFailed, failedByID(out.Body.Failed))
			}
			for id, want := range tt.wantChecked {
				assert.Equal(t, want, repo.Competitors[id].CheckedInAt != nil, id.String())
			}
		})
	}
}

func TestDeleteCompetitors(t *testing.T) {
	t.Parallel()
	removable := seeded("Lee", "Kiefer", competitor.RatingA, "")
	fenced := seeded("Mariel", "Zagunis", competitor.RatingA, "")
	unknown := uuid.New()

	t.Run("deletes what it can and reports the rest", func(t *testing.T) {
		t.Parallel()
		repo := NewFakeCompetitorRepository(removable, fenced)
		repo.Fenced = map[uuid.UUID]bool{fenced.ID: true}

		out, err := NewTestService(repo).DeleteCompetitors(callerCtx(t, TestAdminID), &competitor.CompetitorDeleteBatchInput{
			Body: competitor.CompetitorDeleteBatchBody{
				TournamentID: TestTournamentID.String(), IDs: idStrings(removable.ID, fenced.ID, unknown),
			},
		})

		require.NoError(t, err)
		assert.Equal(t, idStrings(removable.ID), out.Body.Succeeded)
		assert.Equal(t, map[string]string{
			fenced.ID.String(): "a competitor who has fenced a bout cannot be deleted",
			unknown.String():   "competitor not found",
		}, failedByID(out.Body.Failed))
		assert.NotContains(t, repo.Competitors, removable.ID)
		assert.Contains(t, repo.Competitors, fenced.ID)
	})

	for name, caller := range map[string]uuid.UUID{"referee": TestRefereeID, "admin of another tournament": TestOtherAdminID} {
		t.Run(name+" is refused", func(t *testing.T) {
			t.Parallel()
			repo := NewFakeCompetitorRepository(removable)

			_, err := NewTestService(repo).DeleteCompetitors(callerCtx(t, caller), &competitor.CompetitorDeleteBatchInput{
				Body: competitor.CompetitorDeleteBatchBody{
					TournamentID: TestTournamentID.String(), IDs: idStrings(removable.ID),
				},
			})

			code, _ := apiError(t, err)
			assert.Equal(t, http.StatusForbidden, code)
			assert.Contains(t, repo.Competitors, removable.ID)
		})
	}
}

func TestCreateCompetitors(t *testing.T) {
	t.Parallel()
	stored := seeded("Lee", "Kiefer", competitor.RatingA, "")
	taken := "100000001"
	stored.MemberNumber = &taken
	fresh := "100000002"

	item := func(change func(*competitor.CompetitorCreateBody)) competitor.CompetitorCreateBody {
		body := validCreateBody()
		change(&body)
		return body
	}

	tests := []struct {
		name       string
		items      []competitor.CompetitorCreateBody
		wantFirst  []string
		wantFailed map[int]string
		wantStored int
	}{
		{
			name: "creates valid items in request order",
			items: []competitor.CompetitorCreateBody{
				item(func(b *competitor.CompetitorCreateBody) { b.FirstName = "Ann" }),
				item(func(b *competitor.CompetitorCreateBody) { b.FirstName = "Bea" }),
			},
			wantFirst: []string{"Ann", "Bea"}, wantFailed: map[int]string{}, wantStored: 3,
		},
		{
			name: "member number already stored fails only that item",
			items: []competitor.CompetitorCreateBody{
				item(func(b *competitor.CompetitorCreateBody) { b.FirstName = "Ann" }),
				item(func(b *competitor.CompetitorCreateBody) { b.MemberNumber = taken }),
			},
			wantFirst: []string{"Ann"}, wantFailed: map[int]string{1: competitor.DuplicateMemberNumberMessage}, wantStored: 2,
		},
		{
			name: "member number repeated within the batch fails the second item",
			items: []competitor.CompetitorCreateBody{
				item(func(b *competitor.CompetitorCreateBody) { b.FirstName = "Ann"; b.MemberNumber = fresh }),
				item(func(b *competitor.CompetitorCreateBody) { b.FirstName = "Bea"; b.MemberNumber = fresh }),
			},
			wantFirst: []string{"Ann"}, wantFailed: map[int]string{1: competitor.DuplicateMemberNumberMessage}, wantStored: 2,
		},
		{
			name: "blank name fails validation for that item",
			items: []competitor.CompetitorCreateBody{
				item(func(b *competitor.CompetitorCreateBody) { b.FirstName = "   " }),
				item(func(b *competitor.CompetitorCreateBody) { b.FirstName = "Bea" }),
			},
			wantFirst: []string{"Bea"}, wantFailed: map[int]string{0: "first name must not be blank"}, wantStored: 2,
		},
		{
			name: "event of another tournament or a missing event fails",
			items: []competitor.CompetitorCreateBody{
				item(func(b *competitor.CompetitorCreateBody) { b.EventID = foreignTestEventID.String() }),
				item(func(b *competitor.CompetitorCreateBody) { b.EventID = uuid.NewString() }),
				item(func(b *competitor.CompetitorCreateBody) { b.FirstName = "Cal"; b.EventID = otherTestEventID.String() }),
			},
			wantFirst: []string{"Cal"}, wantFailed: map[int]string{0: "event not found", 1: "event not found"}, wantStored: 2,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			repo := NewFakeCompetitorRepository(stored)

			out, err := NewTestService(repo).CreateCompetitors(callerCtx(t, TestAdminID), &competitor.CompetitorCreateBatchInput{
				Body: competitor.CompetitorCreateBatchBody{TournamentID: TestTournamentID.String(), Competitors: tt.items},
			})

			require.NoError(t, err)
			gotFirst := make([]string, 0, len(out.Body.Created))
			for _, created := range out.Body.Created {
				gotFirst = append(gotFirst, created.FirstName)
				assert.Equal(t, TestTournamentID.String(), created.TournamentID)
			}
			assert.Equal(t, tt.wantFirst, gotFirst)
			gotFailed := make(map[int]string, len(out.Body.Failed))
			for _, f := range out.Body.Failed {
				gotFailed[f.Index] = f.Message
			}
			assert.Equal(t, tt.wantFailed, gotFailed)
			assert.Len(t, repo.Competitors, tt.wantStored)
		})
	}

	t.Run("referee is refused and nothing is created", func(t *testing.T) {
		t.Parallel()
		repo := NewFakeCompetitorRepository()

		_, err := NewTestService(repo).CreateCompetitors(callerCtx(t, TestRefereeID), &competitor.CompetitorCreateBatchInput{
			Body: competitor.CompetitorCreateBatchBody{
				TournamentID: TestTournamentID.String(), Competitors: []competitor.CompetitorCreateBody{validCreateBody()},
			},
		})

		code, _ := apiError(t, err)
		assert.Equal(t, http.StatusForbidden, code)
		assert.Empty(t, repo.Competitors)
	})
}

func TestBatchEndpoints(t *testing.T) {
	t.Parallel()
	stored := seeded("Lee", "Kiefer", competitor.RatingA, "")
	tournamentID := TestTournamentID.String()
	tooMany := make([]string, 5001)
	for i := range tooMany {
		tooMany[i] = uuid.NewString()
	}

	tests := []struct {
		name string
		path string
		body map[string]any
	}{
		{"check-in rejects an empty id list", "batch-check-in", map[string]any{"tournamentId": tournamentID, "ids": []string{}, "checkedIn": true}},
		{"check-in rejects a missing checkedIn", "batch-check-in", map[string]any{"tournamentId": tournamentID, "ids": []string{stored.ID.String()}}},
		{"delete rejects an empty id list", "batch-delete", map[string]any{"tournamentId": tournamentID, "ids": []string{}}},
		{"delete rejects 5001 ids", "batch-delete", map[string]any{"tournamentId": tournamentID, "ids": tooMany}},
		{"delete rejects repeated ids", "batch-delete", map[string]any{"tournamentId": tournamentID, "ids": []string{stored.ID.String(), stored.ID.String()}}},
		{"delete rejects a bad tournament id", "batch-delete", map[string]any{"tournamentId": "nope", "ids": []string{stored.ID.String()}}},
		{"create rejects an empty list", "batch-create", map[string]any{"tournamentId": tournamentID, "competitors": []any{}}},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			resp := newTestAPI(t, stored).PostCtx(adminCtx(t), batchPath+tt.path, tt.body)
			assert.Equal(t, http.StatusUnprocessableEntity, resp.Code)
		})
	}

	t.Run("serialises empty failed as an array", func(t *testing.T) {
		t.Parallel()
		resp := newTestAPI(t, stored).PostCtx(adminCtx(t), batchPath+"batch-check-in",
			map[string]any{"tournamentId": tournamentID, "ids": []string{stored.ID.String()}, "checkedIn": true})

		require.Equal(t, http.StatusOK, resp.Code)
		body := decodeBody(t, resp.Body.Bytes())
		assert.Equal(t, []any{stored.ID.String()}, body["succeeded"])
		assert.Equal(t, []any{}, body["failed"])
	})

	t.Run("create reports the failed index with status 200", func(t *testing.T) {
		t.Parallel()
		resp := newTestAPI(t, stored).PostCtx(adminCtx(t), batchPath+"batch-create", map[string]any{
			"tournamentId": tournamentID,
			"competitors":  []any{createRequest(nil), createRequest(map[string]any{"firstName": " "})},
		})

		require.Equal(t, http.StatusOK, resp.Code)
		body := decodeBody(t, resp.Body.Bytes())
		assert.Len(t, body["created"], 1)
		assert.Equal(t, []any{map[string]any{"index": float64(1), "message": "first name must not be blank"}}, body["failed"])
	})
}
