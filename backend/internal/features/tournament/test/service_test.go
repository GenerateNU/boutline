package test

import (
	"context"
	"errors"
	"fmt"
	"math"
	"net/http"
	"strings"
	"testing"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func seeded(name string, status tournament.TournamentStatus) tournament.Tournament {
	id := uuid.New()

	return tournament.Tournament{
		ID:         id,
		Name:       name,
		Visibility: tournament.TournamentVisibilityPrivate,
		Code:       strings.ToUpper(strings.ReplaceAll(id.String(), "-", ""))[:tournament.TournamentCodeLength],
		Status:     status,
		CreatedBy:  uuid.New(),
	}
}

func apiError(t *testing.T, err error) (int, string) {
	t.Helper()

	var model *huma.ErrorModel
	require.ErrorAs(t, err, &model)

	return model.Status, model.Detail
}

func createInput(name string, visibility tournament.TournamentVisibility) *tournament.TournamentCreateInput {
	return &tournament.TournamentCreateInput{
		Body: tournament.TournamentCreateBody{
			Name:       name,
			Visibility: visibility,
		},
	}
}

const forbiddenDetail = "this requires the admin role in the tournament"

func ptr[T any](v T) *T { return &v }

func TestCreateTournament(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name           string
		input          *tournament.TournamentCreateInput
		caller         Caller
		wantName       string
		wantVisibility tournament.TournamentVisibility
		wantCode       int
		wantDetail     string
	}{
		{
			name:           "trims the name and defaults to private",
			input:          createInput("  spaced out  ", ""),
			wantName:       "spaced out",
			wantVisibility: tournament.TournamentVisibilityPrivate,
		},
		{
			name:           "keeps an explicit visibility",
			input:          createInput("open bracket", tournament.TournamentVisibilityPublic),
			wantName:       "open bracket",
			wantVisibility: tournament.TournamentVisibilityPublic,
		},
		{
			name:       "rejects a name that is only whitespace",
			input:      createInput("   ", ""),
			wantCode:   http.StatusBadRequest,
			wantDetail: "name must not be blank",
		},
		{
			name:       "rejects an unknown visibility",
			input:      createInput("fine", tournament.TournamentVisibility("nope")),
			wantCode:   http.StatusBadRequest,
			wantDetail: `unknown visibility "nope"`,
		},
		{
			name:       "refuses a caller who is not signed in",
			input:      createInput("fine", ""),
			caller:     CallerAnonymous,
			wantCode:   http.StatusForbidden,
			wantDetail: "sign in to create a tournament",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			members := NewFakeTournamentUserRepository()
			repo := NewFakeTournamentRepository()
			repo.Members = members
			out, err := tournament.NewTournamentService(repo, members, false).
				CreateTournament(tt.caller.Context(t.Context()), tt.input)

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Nil(t, out)
				assert.Empty(t, repo.Tournaments)
				assert.Empty(t, members.Memberships)

				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.wantName, out.Body.Name)
			assert.Equal(t, tt.wantVisibility, out.Body.Visibility)
			assert.Equal(t, tournament.TournamentStatusPending, out.Body.Status)
			assert.Nil(t, out.Body.CompletedAt)
			assert.Equal(t, TestAdminID.String(), out.Body.CreatedBy, "the signed-in caller should be the creator")
			assert.Len(t, repo.Tournaments, 1)

			assert.Len(t, members.Memberships, 1, "the creator should be the only member")
			creatorMembership, err := members.GetTournamentUser(t.Context(), uuid.MustParse(out.Body.ID), TestAdminID)
			require.NoError(t, err)
			assert.Equal(t, tournamentuser.TournamentUserRoleAdmin, creatorMembership.Role)
		})
	}
}

func TestCreateTournamentGeneratesACode(t *testing.T) {
	t.Parallel()

	ctx := CallerAdmin.Context(t.Context())
	service := tournament.NewTournamentService(NewFakeTournamentRepository(), NewFakeTournamentUserRepository(), false)

	first, err := service.CreateTournament(ctx, createInput("one", ""))
	require.NoError(t, err)
	second, err := service.CreateTournament(ctx, createInput("two", ""))
	require.NoError(t, err)

	assert.Len(t, first.Body.Code, tournament.TournamentCodeLength)
	assert.Equal(t, strings.ToUpper(first.Body.Code), first.Body.Code)
	assert.NotEqual(t, first.Body.Code, second.Body.Code)

	assert.NotContains(t, first.Body.Code, "0")
	assert.NotContains(t, first.Body.Code, "O")
	assert.NotContains(t, first.Body.Code, "1")
	assert.NotContains(t, first.Body.Code, "I")
	assert.NotContains(t, first.Body.Code, "L")
}

func TestCreateTournamentKeepsTheScheduledStart(t *testing.T) {
	t.Parallel()

	startTime := time.Now().UTC().Add(time.Hour)

	out, err := tournament.NewTournamentService(NewFakeTournamentRepository(), NewFakeTournamentUserRepository(), false).
		CreateTournament(CallerAdmin.Context(t.Context()), &tournament.TournamentCreateInput{
			Body: tournament.TournamentCreateBody{
				Name:      "scheduled",
				StartTime: &startTime,
			},
		})

	require.NoError(t, err)
	require.NotNil(t, out.Body.StartTime)
	assert.Equal(t, startTime, *out.Body.StartTime)
	assert.Nil(t, out.Body.StartedAt)
}

func TestCreateTournamentRejectsAnUnknownCreator(t *testing.T) {
	t.Parallel()

	repo := NewFakeTournamentRepository()
	repo.Err = fmt.Errorf("create tournament: %w",
		errs.Public("created_by must reference an existing user", errs.ErrInvalidInput))

	_, err := tournament.NewTournamentService(repo, NewFakeTournamentUserRepository(), false).
		CreateTournament(CallerAdmin.Context(t.Context()), createInput("orphan", ""))

	code, detail := apiError(t, err)
	assert.Equal(t, http.StatusBadRequest, code)
	assert.Equal(t, "created_by must reference an existing user", detail)
}

func TestGetTournamentByID(t *testing.T) {
	t.Parallel()

	stored := seeded("stored", tournament.TournamentStatusPending)
	service := tournament.NewTournamentService(NewFakeTournamentRepository(stored), NewFakeTournamentUserRepository(), false)

	t.Run("returns the stored tournament", func(t *testing.T) {
		t.Parallel()

		out, err := service.GetTournamentByID(t.Context(),
			&tournament.TournamentIDInput{ID: stored.ID.String()})

		require.NoError(t, err)
		assert.Equal(t, stored.ID.String(), out.Body.ID)
		assert.Equal(t, stored.Name, out.Body.Name)
	})

	t.Run("reports an unknown id as not found", func(t *testing.T) {
		t.Parallel()

		_, err := service.GetTournamentByID(t.Context(),
			&tournament.TournamentIDInput{ID: uuid.New().String()})

		code, detail := apiError(t, err)
		assert.Equal(t, http.StatusNotFound, code)
		assert.Equal(t, "not found", detail)
	})

	t.Run("rejects an id that is not a uuid", func(t *testing.T) {
		t.Parallel()

		_, err := service.GetTournamentByID(t.Context(),
			&tournament.TournamentIDInput{ID: "not-a-uuid"})

		code, _ := apiError(t, err)
		assert.Equal(t, http.StatusBadRequest, code)
	})
}

func TestGetTournamentByCodeIsCaseInsensitive(t *testing.T) {
	t.Parallel()

	stored := seeded("stored", tournament.TournamentStatusPending)
	service := tournament.NewTournamentService(NewFakeTournamentRepository(stored), NewFakeTournamentUserRepository(), false)

	t.Run("finds the row from a lowercase code", func(t *testing.T) {
		t.Parallel()

		out, err := service.GetTournamentByCode(t.Context(),
			&tournament.TournamentCodeInput{Code: strings.ToLower(stored.Code)})

		require.NoError(t, err)
		assert.Equal(t, stored.Code, out.Body.Code)
	})

	t.Run("trims surrounding whitespace", func(t *testing.T) {
		t.Parallel()

		out, err := service.GetTournamentByCode(t.Context(),
			&tournament.TournamentCodeInput{Code: "  " + stored.Code + "  "})

		require.NoError(t, err)
		assert.Equal(t, stored.ID.String(), out.Body.ID)
	})

	t.Run("reports an unknown code as not found", func(t *testing.T) {
		t.Parallel()

		_, err := service.GetTournamentByCode(t.Context(),
			&tournament.TournamentCodeInput{Code: "ZZZZZZ"})

		code, _ := apiError(t, err)
		assert.Equal(t, http.StatusNotFound, code)
	})
}

func TestGetTournamentByCodeSetsTheUnlockedCookie(t *testing.T) {
	t.Parallel()

	stored := seeded("stored", tournament.TournamentStatusPending)
	public := seeded("public", tournament.TournamentStatusPending)
	public.Visibility = tournament.TournamentVisibilityPublic
	service := tournament.NewTournamentService(NewFakeTournamentRepository(stored, public), NewFakeTournamentUserRepository(), true)

	others := func(n int) []string {
		codes := make([]string, n)
		for i := range codes {
			codes[i] = fmt.Sprintf("OLD%03d", i)
		}

		return codes
	}

	tests := []struct {
		name         string
		existing     []string
		input        string
		wantExpired  []string
		wantNoCookie bool
	}{
		{name: "a public tournament sets no cookie", input: public.Code, wantNoCookie: true},
		{name: "no existing codes", input: stored.Code},
		{
			name:     "an already unlocked code is set again without touching the others",
			existing: []string{"AAAAAA", stored.Code, "BBBBBB"},
			input:    strings.ToLower(stored.Code),
		},
		{
			name:        "the oldest code expires at the cap",
			existing:    others(session.MaxUnlockedCodes),
			input:       stored.Code,
			wantExpired: []string{session.UnlockedCodeCookiePrefix + others(session.MaxUnlockedCodes)[session.MaxUnlockedCodes-1]},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			ctx := session.WithUnlockedCodes(t.Context(), tt.existing)
			out, err := service.GetTournamentByCode(ctx, &tournament.TournamentCodeInput{Code: tt.input})

			require.NoError(t, err)
			if tt.wantNoCookie {
				assert.Empty(t, out.SetCookie)

				return
			}
			require.NotEmpty(t, out.SetCookie)
			set := out.SetCookie[0]
			assert.Equal(t, session.UnlockedCodeCookiePrefix+stored.Code, set.Name)
			assert.Zero(t, set.MaxAge)

			var expired []string
			for _, cookie := range out.SetCookie[1:] {
				assert.Negative(t, cookie.MaxAge)
				expired = append(expired, cookie.Name)
			}
			assert.Equal(t, tt.wantExpired, expired)
			for _, cookie := range out.SetCookie {
				assert.True(t, cookie.Secure)
			}
		})
	}
}

func TestHiddenTournamentReadsAreNotFound(t *testing.T) {
	t.Parallel()

	stored := seeded("stored", tournament.TournamentStatusPending)
	reads := map[string]func(tournament.TournamentService, context.Context) error{
		"list users": func(s tournament.TournamentService, ctx context.Context) error {
			_, err := s.ListUsersByTournament(ctx, &tournament.TournamentUserListInput{
				TournamentID: stored.ID.String(), Limit: 5,
			})

			return err
		},
	}

	for name, read := range reads {
		for _, hidden := range []bool{true, false} {
			t.Run(fmt.Sprintf("%s hidden=%t", name, hidden), func(t *testing.T) {
				t.Parallel()

				members := NewFakeTournamentUserRepository()
				if hidden {
					members.Hidden = map[uuid.UUID]bool{stored.ID: true}
				}
				service := tournament.NewTournamentService(NewFakeTournamentRepository(stored), members, false)

				err := read(service, t.Context())

				if !hidden {
					require.NoError(t, err)

					return
				}
				code, detail := apiError(t, err)
				assert.Equal(t, http.StatusNotFound, code)
				assert.Equal(t, "not found", detail)
			})
		}
	}
}

func TestListTournaments(t *testing.T) {
	t.Parallel()

	mixed := []tournament.Tournament{
		seeded("a pending", tournament.TournamentStatusPending),
		seeded("b active", tournament.TournamentStatusActive),
		seeded("c pending", tournament.TournamentStatusPending),
	}

	oversized := make([]tournament.Tournament, 0, tournament.TournamentMaxPageSize+1)
	for i := range tournament.TournamentMaxPageSize + 1 {
		oversized = append(oversized,
			seeded(fmt.Sprintf("tournament %03d", i), tournament.TournamentStatusPending))
	}

	tests := []struct {
		name       string
		seed       []tournament.Tournament
		input      *tournament.TournamentListInput
		wantNames  []string
		wantCount  int
		wantTotal  int64
		wantLimit  int
		wantOffset int
		wantCode   int
	}{
		{
			name:      "defaults to the first page",
			seed:      mixed,
			input:     &tournament.TournamentListInput{},
			wantNames: []string{"a pending", "b active", "c pending"},
			wantTotal: 3,
			wantLimit: tournament.TournamentDefaultPageSize,
		},
		{
			name:      "filters by status and totals only the matches",
			seed:      mixed,
			input:     &tournament.TournamentListInput{Status: tournament.TournamentStatusActive},
			wantNames: []string{"b active"},
			wantTotal: 1,
			wantLimit: tournament.TournamentDefaultPageSize,
		},
		{
			name:       "applies limit and offset",
			seed:       mixed,
			input:      &tournament.TournamentListInput{Limit: 2, Offset: 1},
			wantNames:  []string{"b active", "c pending"},
			wantTotal:  3,
			wantLimit:  2,
			wantOffset: 1,
		},
		{
			name:      "clamps a limit above the maximum and reports the clamped value",
			seed:      oversized,
			input:     &tournament.TournamentListInput{Limit: 500},
			wantCount: tournament.TournamentMaxPageSize,
			wantTotal: int64(tournament.TournamentMaxPageSize + 1),
			wantLimit: tournament.TournamentMaxPageSize,
		},
		{
			name:      "clamps a page size of zero to the default",
			seed:      oversized,
			input:     &tournament.TournamentListInput{},
			wantCount: tournament.TournamentDefaultPageSize,
			wantTotal: int64(tournament.TournamentMaxPageSize + 1),
			wantLimit: tournament.TournamentDefaultPageSize,
		},
		{
			name:      "treats a negative offset as the first page",
			seed:      mixed,
			input:     &tournament.TournamentListInput{Offset: -5},
			wantNames: []string{"a pending", "b active", "c pending"},
			wantTotal: 3,
			wantLimit: tournament.TournamentDefaultPageSize,
		},
		{
			name:     "rejects an unknown status",
			seed:     mixed,
			input:    &tournament.TournamentListInput{Status: tournament.TournamentStatus("nope")},
			wantCode: http.StatusBadRequest,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			out, err := tournament.NewTournamentService(NewFakeTournamentRepository(tt.seed...), NewFakeTournamentUserRepository(), false).
				ListTournaments(t.Context(), tt.input)

			if tt.wantCode != 0 {
				code, _ := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Nil(t, out)

				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.wantTotal, out.Body.Total)
			assert.Equal(t, tt.wantLimit, out.Body.Limit)
			assert.Equal(t, tt.wantOffset, out.Body.Offset)

			if tt.wantNames != nil {
				names := make([]string, 0, len(out.Body.Data))
				for _, listed := range out.Body.Data {
					names = append(names, listed.Name)
				}
				assert.Equal(t, tt.wantNames, names)

				return
			}

			assert.Len(t, out.Body.Data, tt.wantCount)
		})
	}
}

func TestListTournamentsFilters(t *testing.T) {
	t.Parallel()

	base := time.Date(2026, 6, 1, 12, 0, 0, 0, time.UTC)
	at := func(name string, start *time.Time, visibility tournament.TournamentVisibility) tournament.Tournament {
		row := seeded(name, tournament.TournamentStatusPending)
		row.StartTime = start
		row.Visibility = visibility

		return row
	}
	private, public := tournament.TournamentVisibilityPrivate, tournament.TournamentVisibilityPublic

	seed := []tournament.Tournament{
		at("early", ptr(base.Add(-48*time.Hour)), public),
		at("at from", ptr(base), private),
		at("middle", ptr(base.Add(time.Hour)), public),
		at("at to", ptr(base.Add(2*time.Hour)), public),
		at("late", ptr(base.Add(48*time.Hour)), private),
		at("unscheduled", nil, public),
	}

	tests := []struct {
		name      string
		input     *tournament.TournamentListInput
		wantNames []string
		wantTotal int64
		wantCode  int
	}{
		{
			name:      "only a lower bound",
			input:     &tournament.TournamentListInput{StartFrom: base.Add(time.Hour)},
			wantNames: []string{"at to", "late", "middle"},
			wantTotal: 3,
		},
		{
			name:      "only an upper bound",
			input:     &tournament.TournamentListInput{StartTo: base},
			wantNames: []string{"early"},
			wantTotal: 1,
		},
		{
			name:      "includes the lower bound and excludes the upper bound",
			input:     &tournament.TournamentListInput{StartFrom: base, StartTo: base.Add(2 * time.Hour)},
			wantNames: []string{"at from", "middle"},
			wantTotal: 2,
		},
		{
			name:      "no bounds keeps rows without a start time",
			input:     &tournament.TournamentListInput{},
			wantNames: []string{"at from", "at to", "early", "late", "middle", "unscheduled"},
			wantTotal: 6,
		},
		{
			name:      "total reflects the filter, not the page",
			input:     &tournament.TournamentListInput{StartFrom: base, Limit: 1},
			wantNames: []string{"at from"},
			wantTotal: 4,
		},
		{
			name:     "rejects an upper bound equal to the lower bound",
			input:    &tournament.TournamentListInput{StartFrom: base, StartTo: base},
			wantCode: http.StatusBadRequest,
		},
		{
			name:     "rejects an upper bound before the lower bound",
			input:    &tournament.TournamentListInput{StartFrom: base, StartTo: base.Add(-time.Hour)},
			wantCode: http.StatusBadRequest,
		},
		{
			name:      "visibility public excludes private rows",
			input:     &tournament.TournamentListInput{Visibility: tournament.TournamentVisibilityPublic},
			wantNames: []string{"at to", "early", "middle", "unscheduled"},
			wantTotal: 4,
		},
		{
			name:      "visibility combines with the date range",
			input:     &tournament.TournamentListInput{Visibility: tournament.TournamentVisibilityPrivate, StartTo: base.Add(time.Hour)},
			wantNames: []string{"at from"},
			wantTotal: 1,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			out, err := tournament.NewTournamentService(NewFakeTournamentRepository(seed...), NewFakeTournamentUserRepository(), false).
				ListTournaments(t.Context(), tt.input)

			if tt.wantCode != 0 {
				code, _ := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)

				return
			}

			require.NoError(t, err)
			names := make([]string, 0, len(out.Body.Data))
			for _, listed := range out.Body.Data {
				names = append(names, listed.Name)
			}
			assert.Equal(t, tt.wantNames, names)
			assert.Equal(t, tt.wantTotal, out.Body.Total)
		})
	}
}

func TestListTournamentsWithQuery(t *testing.T) {
	t.Parallel()

	seed := []tournament.Tournament{
		seeded("Northwestern Open", tournament.TournamentStatusPending),
		seeded("Big Ten Championship", tournament.TournamentStatusActive),
	}

	tests := []struct {
		name       string
		input      *tournament.TournamentListInput
		wantNames  []string
		wantTotal  int64
		wantLimit  int
		wantOffset int
	}{
		{
			name:      "matches on the tournament name",
			input:     &tournament.TournamentListInput{Query: "northwestern"},
			wantNames: []string{"Northwestern Open"},
			wantTotal: 1,
			wantLimit: tournament.TournamentDefaultPageSize,
		},
		{
			name:      "a blank term matches every tournament",
			input:     &tournament.TournamentListInput{Query: "   "},
			wantNames: []string{"Big Ten Championship", "Northwestern Open"},
			wantTotal: 2,
			wantLimit: tournament.TournamentDefaultPageSize,
		},
		{
			name:       "applies limit and offset",
			input:      &tournament.TournamentListInput{Query: "n", Limit: 1, Offset: 1},
			wantNames:  []string{"Northwestern Open"},
			wantTotal:  2,
			wantLimit:  1,
			wantOffset: 1,
		},
		{
			name:      "clamps a limit above the maximum",
			input:     &tournament.TournamentListInput{Query: "n", Limit: tournament.TournamentMaxPageSize + 50},
			wantNames: []string{"Big Ten Championship", "Northwestern Open"},
			wantTotal: 2,
			wantLimit: tournament.TournamentMaxPageSize,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeTournamentRepository(seed...)
			out, err := tournament.NewTournamentService(repo, NewFakeTournamentUserRepository(), false).
				ListTournaments(t.Context(), tt.input)

			require.NoError(t, err)
			assert.Equal(t, tt.wantTotal, out.Body.Total)
			assert.Equal(t, tt.wantLimit, out.Body.Limit)
			assert.Equal(t, tt.wantOffset, out.Body.Offset)

			names := make([]string, 0, len(out.Body.Data))
			for _, listed := range out.Body.Data {
				names = append(names, listed.Name)
			}
			assert.Equal(t, tt.wantNames, names)
		})
	}
}

func TestUpdateTournamentByID(t *testing.T) {
	t.Parallel()

	scheduledStart := time.Now().UTC().Add(time.Hour)

	tests := []struct {
		name           string
		seedStatus     tournament.TournamentStatus
		body           tournament.TournamentUpdateBody
		caller         Caller
		useUnknownID   bool
		wantName       string
		wantVisibility tournament.TournamentVisibility
		wantStartTime  *time.Time
		wantCode       int
		wantDetail     string
	}{
		{
			name:           "renames without touching the visibility",
			seedStatus:     tournament.TournamentStatusPending,
			body:           tournament.TournamentUpdateBody{Name: ptr("after")},
			wantName:       "after",
			wantVisibility: tournament.TournamentVisibilityPrivate,
		},
		{
			name:           "changes the visibility without touching the name",
			seedStatus:     tournament.TournamentStatusPending,
			body:           tournament.TournamentUpdateBody{Visibility: ptr(tournament.TournamentVisibilityPublic)},
			wantName:       "before",
			wantVisibility: tournament.TournamentVisibilityPublic,
		},
		{
			name:           "trims the new name",
			seedStatus:     tournament.TournamentStatusPending,
			body:           tournament.TournamentUpdateBody{Name: ptr("  padded  ")},
			wantName:       "padded",
			wantVisibility: tournament.TournamentVisibilityPrivate,
		},
		{
			name:           "still allows an edit while active",
			seedStatus:     tournament.TournamentStatusActive,
			body:           tournament.TournamentUpdateBody{Name: ptr("renamed mid-run")},
			wantName:       "renamed mid-run",
			wantVisibility: tournament.TournamentVisibilityPrivate,
		},
		{
			name:           "sets the scheduled start on its own",
			seedStatus:     tournament.TournamentStatusPending,
			body:           tournament.TournamentUpdateBody{StartTime: ptr(scheduledStart)},
			wantName:       "before",
			wantVisibility: tournament.TournamentVisibilityPrivate,
			wantStartTime:  ptr(scheduledStart),
		},
		{
			name:       "refuses a patch that would change nothing",
			seedStatus: tournament.TournamentStatusPending,
			body:       tournament.TournamentUpdateBody{},
			wantCode:   http.StatusBadRequest,
			wantDetail: "provide at least one field to update",
		},
		{
			name:       "rejects a name that is only whitespace",
			seedStatus: tournament.TournamentStatusPending,
			body:       tournament.TournamentUpdateBody{Name: ptr("   ")},
			wantCode:   http.StatusBadRequest,
			wantDetail: "name must not be blank",
		},
		{
			name:       "rejects an unknown visibility",
			seedStatus: tournament.TournamentStatusPending,
			body:       tournament.TournamentUpdateBody{Visibility: ptr(tournament.TournamentVisibility("nope"))},
			wantCode:   http.StatusBadRequest,
			wantDetail: `unknown visibility "nope"`,
		},
		{
			name:       "refuses to edit a tournament that has ended",
			seedStatus: tournament.TournamentStatusEnded,
			body:       tournament.TournamentUpdateBody{Name: ptr("too late")},
			wantCode:   http.StatusConflict,
			wantDetail: "tournament has ended and can no longer be edited",
		},
		{
			name:         "refuses an unknown id, since nobody holds a role in it",
			seedStatus:   tournament.TournamentStatusPending,
			body:         tournament.TournamentUpdateBody{Name: ptr("after")},
			useUnknownID: true,
			wantCode:     http.StatusForbidden,
			wantDetail:   forbiddenDetail,
		},
		{
			name:       "refuses a caller who is not signed in",
			seedStatus: tournament.TournamentStatusPending,
			body:       tournament.TournamentUpdateBody{Name: ptr("after")},
			caller:     CallerAnonymous,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
		{
			name:       "refuses a user who is not a member",
			seedStatus: tournament.TournamentStatusPending,
			body:       tournament.TournamentUpdateBody{Name: ptr("after")},
			caller:     CallerStranger,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
		{
			name:       "refuses a referee",
			seedStatus: tournament.TournamentStatusPending,
			body:       tournament.TournamentUpdateBody{Name: ptr("after")},
			caller:     CallerReferee,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seeded("before", tt.seedStatus)
			repo := NewFakeTournamentRepository(stored)

			id := stored.ID.String()
			if tt.useUnknownID {
				id = uuid.New().String()
			}

			out, err := tournament.NewTournamentService(repo, NewFakeTournamentUserRepository(Staff(stored.ID)...), false).
				UpdateTournamentByID(tt.caller.Context(t.Context()), &tournament.TournamentUpdateInput{ID: id, Body: tt.body})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				if tt.wantDetail != "" {
					assert.Equal(t, tt.wantDetail, detail)
				}
				assert.Nil(t, out)
				assert.Equal(t, "before", repo.Tournaments[stored.ID].Name)

				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.wantName, out.Body.Name)
			assert.Equal(t, tt.wantVisibility, out.Body.Visibility)

			assert.Equal(t, tt.wantName, repo.Tournaments[stored.ID].Name)
			assert.Equal(t, tt.wantVisibility, repo.Tournaments[stored.ID].Visibility)
			assert.Equal(t, tt.wantStartTime, repo.Tournaments[stored.ID].StartTime)
		})
	}
}

func TestStartTournament(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		seedStatus tournament.TournamentStatus
		events     FakeEventCounts
		caller     Caller
		wantCode   int
		wantDetail string
	}{
		{
			name:       "moves a pending tournament with a pool in every event to active",
			seedStatus: tournament.TournamentStatusPending,
			events:     FakeEventCounts{Total: 2},
		},
		{
			name:       "refuses a tournament with no events",
			seedStatus: tournament.TournamentStatusPending,
			wantCode:   http.StatusConflict,
			wantDetail: "a tournament needs at least one event before it can start",
		},
		{
			name:       "refuses a tournament with an event that has no pool",
			seedStatus: tournament.TournamentStatusPending,
			events:     FakeEventCounts{Total: 2, WithoutPools: 1},
			wantCode:   http.StatusConflict,
			wantDetail: "every event needs at least one pool before the tournament can start",
		},
		{
			name:       "refuses a caller who is not signed in",
			seedStatus: tournament.TournamentStatusPending,
			events:     FakeEventCounts{Total: 1},
			caller:     CallerAnonymous,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
		{
			name:       "refuses a user who is not a member",
			seedStatus: tournament.TournamentStatusPending,
			events:     FakeEventCounts{Total: 1},
			caller:     CallerStranger,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
		{
			name:       "refuses a referee",
			seedStatus: tournament.TournamentStatusPending,
			events:     FakeEventCounts{Total: 1},
			caller:     CallerReferee,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
		{
			name:       "refuses a tournament that has already started",
			seedStatus: tournament.TournamentStatusActive,
			wantCode:   http.StatusConflict,
			wantDetail: "only a pending tournament can be started",
		},
		{
			name:       "refuses a tournament that has ended",
			seedStatus: tournament.TournamentStatusEnded,
			wantCode:   http.StatusConflict,
			wantDetail: "only a pending tournament can be started",
		},
		{
			name:       "reports the status before missing pools",
			seedStatus: tournament.TournamentStatusActive,
			events:     FakeEventCounts{Total: 2, WithoutPools: 2},
			wantCode:   http.StatusConflict,
			wantDetail: "only a pending tournament can be started",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seeded("bracket", tt.seedStatus)
			repo := NewFakeTournamentRepository(stored)
			repo.EventCounts = map[uuid.UUID]FakeEventCounts{stored.ID: tt.events}

			out, err := tournament.NewTournamentService(repo, NewFakeTournamentUserRepository(Staff(stored.ID)...), false).
				StartTournament(tt.caller.Context(t.Context()), &tournament.TournamentIDInput{ID: stored.ID.String()})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Equal(t, tt.seedStatus, repo.Tournaments[stored.ID].Status)
				assert.Nil(t, repo.Tournaments[stored.ID].StartedAt)

				return
			}

			require.NoError(t, err)
			assert.Equal(t, tournament.TournamentStatusActive, out.Body.Status)
			assert.Equal(t, tournament.TournamentStatusActive, repo.Tournaments[stored.ID].Status)
			assert.NotNil(t, out.Body.StartedAt)
			assert.NotNil(t, repo.Tournaments[stored.ID].StartedAt)
			assert.Nil(t, out.Body.CompletedAt)
		})
	}
}

func TestCompleteTournament(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		seedStatus tournament.TournamentStatus
		caller     Caller
		wantCode   int
		wantDetail string
	}{
		{name: "moves an active tournament to end", seedStatus: tournament.TournamentStatusActive},
		{
			name:       "refuses a caller who is not signed in",
			seedStatus: tournament.TournamentStatusActive,
			caller:     CallerAnonymous,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
		{
			name:       "refuses a user who is not a member",
			seedStatus: tournament.TournamentStatusActive,
			caller:     CallerStranger,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
		{
			name:       "refuses a referee",
			seedStatus: tournament.TournamentStatusActive,
			caller:     CallerReferee,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
		{
			name:       "refuses a tournament that has not started",
			seedStatus: tournament.TournamentStatusPending,
			wantCode:   http.StatusConflict,
			wantDetail: "only an active tournament can be completed",
		},
		{
			name:       "refuses a tournament that has already ended",
			seedStatus: tournament.TournamentStatusEnded,
			wantCode:   http.StatusConflict,
			wantDetail: "only an active tournament can be completed",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seeded("bracket", tt.seedStatus)
			repo := NewFakeTournamentRepository(stored)

			out, err := tournament.NewTournamentService(repo, NewFakeTournamentUserRepository(Staff(stored.ID)...), false).
				CompleteTournament(tt.caller.Context(t.Context()), &tournament.TournamentIDInput{ID: stored.ID.String()})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Equal(t, tt.seedStatus, repo.Tournaments[stored.ID].Status)
				assert.Nil(t, repo.Tournaments[stored.ID].CompletedAt)

				return
			}

			require.NoError(t, err)
			assert.Equal(t, tournament.TournamentStatusEnded, out.Body.Status)
			require.NotNil(t, out.Body.CompletedAt)
			assert.NotNil(t, repo.Tournaments[stored.ID].CompletedAt)
		})
	}
}

func TestRepositoryFailureIsNotAClientError(t *testing.T) {
	t.Parallel()

	repo := NewFakeTournamentRepository()
	repo.Err = errors.New("connection refused")

	_, err := tournament.NewTournamentService(repo, NewFakeTournamentUserRepository(), false).
		ListTournaments(t.Context(), &tournament.TournamentListInput{})

	code, detail := apiError(t, err)
	assert.Equal(t, http.StatusInternalServerError, code)
	assert.Equal(t, "internal server error", detail)
}

func seededMembership(tournamentID, userID uuid.UUID, role tournamentuser.TournamentUserRole) tournamentuser.TournamentUser {
	return tournamentuser.TournamentUser{TournamentID: tournamentID, UserID: userID, Role: role}
}

// tournamentCreatedBy is the tournament the staff tests manage, so the creator
// guard has a created_by to read.
func tournamentCreatedBy(tournamentID, creator uuid.UUID) tournament.Tournament {
	return tournament.Tournament{ID: tournamentID, Name: "staffed", CreatedBy: creator}
}

func TestAddTournamentUser(t *testing.T) {
	t.Parallel()

	tournamentID := uuid.New()
	existing := uuid.New()
	existingAdmin := uuid.New()

	tests := []struct {
		name         string
		tournamentID string
		userID       string
		role         tournamentuser.TournamentUserRole
		caller       Caller
		wantRole     tournamentuser.TournamentUserRole
		wantCode     int
		wantDetail   string
	}{
		{
			name:         "adds a referee",
			tournamentID: tournamentID.String(),
			userID:       uuid.New().String(),
			role:         tournamentuser.TournamentUserRoleReferee,
			wantRole:     tournamentuser.TournamentUserRoleReferee,
		},
		{
			name:         "adds an admin",
			tournamentID: tournamentID.String(),
			userID:       uuid.New().String(),
			role:         tournamentuser.TournamentUserRoleAdmin,
			wantRole:     tournamentuser.TournamentUserRoleAdmin,
		},
		{
			name:         "rejects an unknown role",
			tournamentID: tournamentID.String(),
			userID:       uuid.New().String(),
			role:         tournamentuser.TournamentUserRole("scorekeeper"),
			wantCode:     http.StatusBadRequest,
			wantDetail:   `unknown role "scorekeeper"`,
		},
		{
			name:         "rejects a tournament id that is not a uuid",
			tournamentID: "not-a-uuid",
			userID:       uuid.New().String(),
			role:         tournamentuser.TournamentUserRoleReferee,
			wantCode:     http.StatusBadRequest,
			wantDetail:   "id must be a valid uuid",
		},
		{
			name:         "rejects a user id that is not a uuid",
			tournamentID: tournamentID.String(),
			userID:       "not-a-uuid",
			role:         tournamentuser.TournamentUserRoleReferee,
			wantCode:     http.StatusBadRequest,
			wantDetail:   "user_id must be a valid uuid",
		},
		{
			name:         "names the role an already-added referee holds",
			tournamentID: tournamentID.String(),
			userID:       existing.String(),
			role:         tournamentuser.TournamentUserRoleAdmin,
			wantCode:     http.StatusConflict,
			wantDetail:   "This user is already a referee in this tournament",
		},
		{
			name:         "explains that an admin can't also be added as a referee",
			tournamentID: tournamentID.String(),
			userID:       existingAdmin.String(),
			role:         tournamentuser.TournamentUserRoleReferee,
			wantCode:     http.StatusConflict,
			wantDetail: "This user is already an admin of this tournament, and each person holds one role " +
				"per tournament. An admin can still referee a pool they're assigned to.",
		},
		{
			name:         "refuses a caller who is not signed in",
			tournamentID: tournamentID.String(),
			userID:       uuid.New().String(),
			role:         tournamentuser.TournamentUserRoleReferee,
			caller:       CallerAnonymous,
			wantCode:     http.StatusForbidden,
			wantDetail:   forbiddenDetail,
		},
		{
			name:         "refuses a user who is not a member",
			tournamentID: tournamentID.String(),
			userID:       uuid.New().String(),
			role:         tournamentuser.TournamentUserRoleReferee,
			caller:       CallerStranger,
			wantCode:     http.StatusForbidden,
			wantDetail:   forbiddenDetail,
		},
		{
			name:         "refuses a referee",
			tournamentID: tournamentID.String(),
			userID:       uuid.New().String(),
			role:         tournamentuser.TournamentUserRoleReferee,
			caller:       CallerReferee,
			wantCode:     http.StatusForbidden,
			wantDetail:   forbiddenDetail,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeTournamentUserRepository(append(Staff(tournamentID),
				seededMembership(tournamentID, existing, tournamentuser.TournamentUserRoleReferee),
				seededMembership(tournamentID, existingAdmin, tournamentuser.TournamentUserRoleAdmin))...)
			service := tournament.NewTournamentService(NewFakeTournamentRepository(), repo, false)

			output, err := service.AddTournamentUser(tt.caller.Context(t.Context()), &tournament.TournamentUserAddInput{
				TournamentID: tt.tournamentID,
				Body:         tournament.TournamentUserAddBody{UserID: tt.userID, Role: tt.role},
			})

			if tt.wantCode != 0 {
				status, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, status)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Len(t, repo.Memberships, 4) // the staff plus the two seeded above, unchanged

				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.wantRole, output.Body.Role)
			assert.Equal(t, tt.userID, output.Body.UserID)
			assert.Equal(t, tt.tournamentID, output.Body.TournamentID)
		})
	}
}

func TestListUsersByTournament(t *testing.T) {
	t.Parallel()

	tournamentID := uuid.New()
	other := uuid.New()
	yan, sam, ada, stranger := uuid.New(), uuid.New(), uuid.New(), uuid.New()
	names := map[uuid.UUID][2]string{
		yan:      {"Yan", "Wang"},
		sam:      {"Sam", "Rivera"},
		ada:      {"Ada", "Lee"},
		stranger: {"Zed", "Other"},
	}
	seed := []tournamentuser.TournamentUser{
		seededMembership(tournamentID, yan, tournamentuser.TournamentUserRoleReferee),
		seededMembership(tournamentID, sam, tournamentuser.TournamentUserRoleReferee),
		seededMembership(tournamentID, ada, tournamentuser.TournamentUserRoleAdmin),
		seededMembership(other, stranger, tournamentuser.TournamentUserRoleReferee),
	}

	tests := []struct {
		name         string
		tournamentID uuid.UUID
		input        tournament.TournamentUserListInput
		wantTotal    int64
		wantLen      int
		wantLimit    int
		wantLast     []string
	}{
		{
			name:         "returns a page and the unpaged total for that tournament only",
			tournamentID: tournamentID,
			input:        tournament.TournamentUserListInput{Limit: 1},
			wantTotal:    3,
			wantLen:      1,
			wantLimit:    1,
		},
		{
			name:         "skips past the offset",
			tournamentID: tournamentID,
			input:        tournament.TournamentUserListInput{Limit: 5, Offset: 2},
			wantTotal:    3,
			wantLen:      1,
			wantLimit:    5,
		},
		{
			name:         "filters by role",
			tournamentID: tournamentID,
			input:        tournament.TournamentUserListInput{Role: tournamentuser.TournamentUserRoleReferee},
			wantTotal:    2,
			wantLen:      2,
			wantLimit:    tournament.TournamentDefaultPageSize,
			wantLast:     []string{"Rivera", "Wang"},
		},
		{
			name:         "filters by name and trims the term",
			tournamentID: tournamentID,
			input:        tournament.TournamentUserListInput{Query: "  riv "},
			wantTotal:    1,
			wantLen:      1,
			wantLimit:    tournament.TournamentDefaultPageSize,
			wantLast:     []string{"Rivera"},
		},
		{
			name:         "combines role and name filters",
			tournamentID: tournamentID,
			input:        tournament.TournamentUserListInput{Role: tournamentuser.TournamentUserRoleReferee, Query: "lee"},
			wantTotal:    0,
			wantLen:      0,
			wantLimit:    tournament.TournamentDefaultPageSize,
		},
		{
			name:         "defaults the page size",
			tournamentID: tournamentID,
			input:        tournament.TournamentUserListInput{},
			wantTotal:    3,
			wantLen:      3,
			wantLimit:    tournament.TournamentDefaultPageSize,
		},
		{
			name:         "clamps the page size",
			tournamentID: tournamentID,
			input:        tournament.TournamentUserListInput{Limit: 5000},
			wantTotal:    3,
			wantLen:      3,
			wantLimit:    tournament.TournamentMaxPageSize,
		},
		{
			name:         "returns an empty page for a tournament with no members",
			tournamentID: uuid.New(),
			input:        tournament.TournamentUserListInput{},
			wantTotal:    0,
			wantLen:      0,
			wantLimit:    tournament.TournamentDefaultPageSize,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeTournamentUserRepository(seed...)
			repo.Names = names
			service := tournament.NewTournamentService(NewFakeTournamentRepository(), repo, false)

			tt.input.TournamentID = tt.tournamentID.String()
			output, err := service.ListUsersByTournament(context.Background(), &tt.input)

			require.NoError(t, err)
			assert.Len(t, output.Body.Data, tt.wantLen)
			assert.Equal(t, tt.wantTotal, output.Body.Total)
			assert.Equal(t, tt.wantLimit, output.Body.Limit)

			if tt.wantLast != nil {
				lastNames := make([]string, 0, len(output.Body.Data))
				for _, row := range output.Body.Data {
					lastNames = append(lastNames, row.LastName)
				}
				assert.ElementsMatch(t, tt.wantLast, lastNames)
			}
		})
	}

	t.Run("includes the member's name and role", func(t *testing.T) {
		t.Parallel()

		repo := NewFakeTournamentUserRepository(seed...)
		repo.Names = names
		service := tournament.NewTournamentService(NewFakeTournamentRepository(), repo, false)

		output, err := service.ListUsersByTournament(context.Background(), &tournament.TournamentUserListInput{
			TournamentID: tournamentID.String(),
			Query:        "yan",
		})

		require.NoError(t, err)
		require.Len(t, output.Body.Data, 1)
		row := output.Body.Data[0]
		assert.Equal(t, yan.String(), row.UserID)
		assert.Equal(t, "Yan", row.FirstName)
		assert.Equal(t, "Wang", row.LastName)
		assert.Equal(t, tournamentuser.TournamentUserRoleReferee, row.Role)
	})
}

func TestListUsersByTournamentStaffFilters(t *testing.T) {
	t.Parallel()

	tournamentID := uuid.New()
	sam := uuid.New()
	poolOne, poolTwo := uuid.New(), uuid.New()
	seed := append(Staff(tournamentID),
		tournamentuser.TournamentUser{TournamentID: tournamentID, UserID: sam, Role: tournamentuser.TournamentUserRoleReferee})

	tests := []struct {
		name       string
		caller     Caller
		input      tournament.TournamentUserListInput
		wantStatus int
		wantLast   []string
		wantEmails bool
	}{
		{
			name:       "an admin sees every member's email",
			caller:     CallerAdmin,
			wantLast:   []string{"Admin", "Referee", "Rivera"},
			wantEmails: true,
		},
		{
			name:     "a referee sees no emails",
			caller:   CallerReferee,
			wantLast: []string{"Admin", "Referee", "Rivera"},
		},
		{
			name:     "anyone can filter by pool",
			caller:   CallerAnonymous,
			input:    tournament.TournamentUserListInput{Pool: poolTwo.String()},
			wantLast: []string{"Rivera"},
		},
		{
			name:       "rejects a pool that isn't an id",
			caller:     CallerAnonymous,
			input:      tournament.TournamentUserListInput{Pool: "2"},
			wantStatus: http.StatusBadRequest,
		},
		{
			name:       "an admin filters by part of an email, ignoring case",
			caller:     CallerAdmin,
			input:      tournament.TournamentUserListInput{Email: "  SAM@ "},
			wantLast:   []string{"Rivera"},
			wantEmails: true,
		},
		{
			name:       "a referee can't filter by email",
			caller:     CallerReferee,
			input:      tournament.TournamentUserListInput{Email: "sam"},
			wantStatus: http.StatusForbidden,
		},
		{
			name:       "nor can a signed-out caller",
			caller:     CallerAnonymous,
			input:      tournament.TournamentUserListInput{Email: "sam"},
			wantStatus: http.StatusForbidden,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeTournamentUserRepository(seed...)
			repo.Names = map[uuid.UUID][2]string{
				TestAdminID:   {"Ada", "Admin"},
				TestRefereeID: {"Rex", "Referee"},
				sam:           {"Sam", "Rivera"},
			}
			repo.Emails = map[uuid.UUID]string{
				TestAdminID:   "ada@boutline.dev",
				TestRefereeID: "rex@boutline.dev",
				sam:           "sam@boutline.dev",
			}
			repo.Pools = map[uuid.UUID][]uuid.UUID{TestRefereeID: {poolOne}, sam: {poolTwo}}
			service := tournament.NewTournamentService(NewFakeTournamentRepository(), repo, false)

			tt.input.TournamentID = tournamentID.String()
			output, err := service.ListUsersByTournament(tt.caller.Context(context.Background()), &tt.input)

			if tt.wantStatus != 0 {
				code, _ := apiError(t, err)
				assert.Equal(t, tt.wantStatus, code)
				return
			}
			require.NoError(t, err)
			lastNames := make([]string, 0, len(output.Body.Data))
			for _, row := range output.Body.Data {
				lastNames = append(lastNames, row.LastName)
				assert.Equal(t, tt.wantEmails, row.Email != nil, "email shown for %s", row.LastName)
			}
			assert.ElementsMatch(t, tt.wantLast, lastNames)
		})
	}
}

func TestListUsersByTournamentRefereeStatusFilters(t *testing.T) {
	t.Parallel()

	tournamentID := uuid.New()
	sam := uuid.New()
	eventID, otherEventID, boutID := uuid.New(), uuid.New(), uuid.New()
	poolID, poolNumber, club := uuid.New(), 1, "Salle Boston"
	score := 3
	assignment := &tournamentuser.MemberAssignment{
		BoutID: boutID, BoutStatus: "active", EventID: eventID, EventName: "Mixed Foil",
		PoolID: &poolID, PoolNumber: &poolNumber, BoutNumber: 4, BoutCount: 6,
		Fencers: [2]tournamentuser.AssignmentFencer{
			{CompetitorID: uuid.New(), FirstName: "Ana", LastName: "Diaz", Club: &club, Score: &score},
			{CompetitorID: uuid.New(), FirstName: "Bo", LastName: "Chen"},
		},
	}
	seed := append(Staff(tournamentID),
		tournamentuser.TournamentUser{TournamentID: tournamentID, UserID: sam, Role: tournamentuser.TournamentUserRoleReferee})

	tests := []struct {
		name       string
		input      tournament.TournamentUserListInput
		wantStatus int
		wantLast   []string
	}{
		{name: "no filter lists everyone", wantLast: []string{"Admin", "Referee", "Rivera"}},
		{
			name:     "occupied",
			input:    tournament.TournamentUserListInput{Status: tournamentuser.MemberStatusOccupied},
			wantLast: []string{"Referee"},
		},
		{
			name:     "scheduled",
			input:    tournament.TournamentUserListInput{Status: tournamentuser.MemberStatusScheduled},
			wantLast: []string{"Rivera"},
		},
		{
			name:     "available",
			input:    tournament.TournamentUserListInput{Status: tournamentuser.MemberStatusAvailable},
			wantLast: []string{"Admin"},
		},
		{
			name:     "an event",
			input:    tournament.TournamentUserListInput{Event: eventID.String()},
			wantLast: []string{"Referee"},
		},
		{
			name:     "an event nobody referees",
			input:    tournament.TournamentUserListInput{Event: otherEventID.String()},
			wantLast: []string{},
		},
		{
			name:     "a bout",
			input:    tournament.TournamentUserListInput{Bout: boutID.String()},
			wantLast: []string{"Referee"},
		},
		{name: "rejects an event that isn't an id", input: tournament.TournamentUserListInput{Event: "x"}, wantStatus: http.StatusBadRequest},
		{name: "rejects a bout that isn't an id", input: tournament.TournamentUserListInput{Bout: "x"}, wantStatus: http.StatusBadRequest},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeTournamentUserRepository(seed...)
			repo.Names = map[uuid.UUID][2]string{
				TestAdminID:   {"Ada", "Admin"},
				TestRefereeID: {"Rex", "Referee"},
				sam:           {"Sam", "Rivera"},
			}
			repo.Statuses = map[uuid.UUID]tournamentuser.MemberStatus{
				TestRefereeID: tournamentuser.MemberStatusOccupied,
				sam:           tournamentuser.MemberStatusScheduled,
			}
			repo.Events = map[uuid.UUID][]uuid.UUID{TestRefereeID: {eventID}}
			repo.Bouts = map[uuid.UUID][]uuid.UUID{TestRefereeID: {boutID}}
			repo.Assignments = map[uuid.UUID]*tournamentuser.MemberAssignment{TestRefereeID: assignment}
			service := tournament.NewTournamentService(NewFakeTournamentRepository(), repo, false)

			tt.input.TournamentID = tournamentID.String()
			output, err := service.ListUsersByTournament(CallerAnonymous.Context(context.Background()), &tt.input)

			if tt.wantStatus != 0 {
				code, _ := apiError(t, err)
				assert.Equal(t, tt.wantStatus, code)
				return
			}
			require.NoError(t, err)
			lastNames := make([]string, 0, len(output.Body.Data))
			for _, row := range output.Body.Data {
				lastNames = append(lastNames, row.LastName)
				if row.LastName != "Referee" {
					assert.Nil(t, row.Assignment, "assignment for %s", row.LastName)
					continue
				}
				require.NotNil(t, row.Assignment)
				assert.Equal(t, boutID.String(), row.Assignment.BoutID)
				assert.Equal(t, poolID.String(), *row.Assignment.PoolID)
				assert.Equal(t, 4, row.Assignment.BoutNumber)
				assert.Equal(t, 6, row.Assignment.BoutCount)
				assert.Equal(t, "Diaz", row.Assignment.Fencers[0].LastName)
				assert.Equal(t, &score, row.Assignment.Fencers[0].Score)
				assert.Nil(t, row.Assignment.Fencers[1].Score)
			}
			assert.ElementsMatch(t, tt.wantLast, lastNames)
		})
	}
}

func TestUpdateTournamentUserRole(t *testing.T) {
	t.Parallel()

	tournamentID := uuid.New()
	userID := uuid.New()

	tests := []struct {
		name       string
		userID     string
		role       tournamentuser.TournamentUserRole
		caller     Caller
		wantRole   tournamentuser.TournamentUserRole
		wantCode   int
		wantDetail string
	}{
		{
			name:     "promotes a referee to admin",
			userID:   userID.String(),
			role:     tournamentuser.TournamentUserRoleAdmin,
			wantRole: tournamentuser.TournamentUserRoleAdmin,
		},
		{
			name:       "rejects an unknown role",
			userID:     userID.String(),
			role:       tournamentuser.TournamentUserRole("nope"),
			wantCode:   http.StatusBadRequest,
			wantDetail: `unknown role "nope"`,
		},
		{
			name:       "reports a user who is not a member as not found",
			userID:     uuid.New().String(),
			role:       tournamentuser.TournamentUserRoleAdmin,
			wantCode:   http.StatusNotFound,
			wantDetail: "not found",
		},
		{
			name:       "refuses a caller who is not signed in",
			userID:     userID.String(),
			role:       tournamentuser.TournamentUserRoleAdmin,
			caller:     CallerAnonymous,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
		{
			name:       "refuses a user who is not a member",
			userID:     userID.String(),
			role:       tournamentuser.TournamentUserRoleAdmin,
			caller:     CallerStranger,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
		{
			name:       "refuses a referee",
			userID:     userID.String(),
			role:       tournamentuser.TournamentUserRoleAdmin,
			caller:     CallerReferee,
			wantCode:   http.StatusForbidden,
			wantDetail: forbiddenDetail,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeTournamentUserRepository(append(Staff(tournamentID),
				seededMembership(tournamentID, userID, tournamentuser.TournamentUserRoleReferee))...)
			service := tournament.NewTournamentService(
				NewFakeTournamentRepository(tournamentCreatedBy(tournamentID, TestAdminID)), repo, false)

			output, err := service.UpdateTournamentUserRole(
				tt.caller.Context(t.Context()),
				&tournament.TournamentUserUpdateRoleInput{
					TournamentID: tournamentID.String(),
					UserID:       tt.userID,
					Body:         tournament.TournamentUserUpdateRoleBody{Role: tt.role},
				})

			if tt.wantCode != 0 {
				status, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, status)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Equal(t, tournamentuser.TournamentUserRoleReferee,
					repo.Memberships[keyOf(tournamentID, userID)].Role)

				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.wantRole, output.Body.Role)
		})
	}
}

func TestRemoveTournamentUser(t *testing.T) {
	t.Parallel()

	tournamentID := uuid.New()
	userID := uuid.New()

	t.Run("removes the membership and is not repeatable", func(t *testing.T) {
		t.Parallel()

		repo := NewFakeTournamentUserRepository(append(Staff(tournamentID),
			seededMembership(tournamentID, userID, tournamentuser.TournamentUserRoleReferee))...)
		service := tournament.NewTournamentService(
			NewFakeTournamentRepository(tournamentCreatedBy(tournamentID, TestAdminID)), repo, false)

		input := &tournament.TournamentUserRemoveInput{
			TournamentID: tournamentID.String(),
			UserID:       userID.String(),
		}

		_, err := service.RemoveTournamentUser(CallerAdmin.Context(t.Context()), input)
		require.NoError(t, err)
		assert.NotContains(t, repo.Memberships, keyOf(tournamentID, userID))

		_, err = service.RemoveTournamentUser(CallerAdmin.Context(t.Context()), input)
		status, detail := apiError(t, err)
		assert.Equal(t, http.StatusNotFound, status)
		assert.Equal(t, "not found", detail)
	})

	t.Run("refuses to remove a referee who is running a pool or bout", func(t *testing.T) {
		t.Parallel()

		repo := NewFakeTournamentUserRepository(append(Staff(tournamentID),
			seededMembership(tournamentID, userID, tournamentuser.TournamentUserRoleReferee))...)
		repo.Statuses = map[uuid.UUID]tournamentuser.MemberStatus{userID: tournamentuser.MemberStatusOccupied}
		service := tournament.NewTournamentService(
			NewFakeTournamentRepository(tournamentCreatedBy(tournamentID, TestAdminID)), repo, false)

		_, err := service.RemoveTournamentUser(CallerAdmin.Context(t.Context()), &tournament.TournamentUserRemoveInput{
			TournamentID: tournamentID.String(),
			UserID:       userID.String(),
		})

		status, detail := apiError(t, err)
		assert.Equal(t, http.StatusConflict, status)
		assert.Equal(t, "this referee is running a pool or bout; reassign it before removing them", detail)
		assert.Contains(t, repo.Memberships, keyOf(tournamentID, userID))
	})

	for name, caller := range map[string]Caller{
		"refuses a caller who is not signed in": CallerAnonymous,
		"refuses a user who is not a member":    CallerStranger,
		"refuses a referee":                     CallerReferee,
	} {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeTournamentUserRepository(append(Staff(tournamentID),
				seededMembership(tournamentID, userID, tournamentuser.TournamentUserRoleReferee))...)
			service := tournament.NewTournamentService(
				NewFakeTournamentRepository(tournamentCreatedBy(tournamentID, TestAdminID)), repo, false)

			_, err := service.RemoveTournamentUser(caller.Context(t.Context()), &tournament.TournamentUserRemoveInput{
				TournamentID: tournamentID.String(),
				UserID:       userID.String(),
			})

			status, detail := apiError(t, err)
			assert.Equal(t, http.StatusForbidden, status)
			assert.Equal(t, forbiddenDetail, detail)
			assert.Contains(t, repo.Memberships, keyOf(tournamentID, userID))
		})
	}

	t.Run("rejects a user id that is not a uuid", func(t *testing.T) {
		t.Parallel()

		service := tournament.NewTournamentService(NewFakeTournamentRepository(), NewFakeTournamentUserRepository(Staff(tournamentID)...), false)

		_, err := service.RemoveTournamentUser(CallerAdmin.Context(t.Context()), &tournament.TournamentUserRemoveInput{
			TournamentID: tournamentID.String(),
			UserID:       "not-a-uuid",
		})

		status, detail := apiError(t, err)
		assert.Equal(t, http.StatusBadRequest, status)
		assert.Equal(t, "user_id must be a valid uuid", detail)
	})
}

func presentLocation(value *tournament.LocationBody) tournament.OptionalLocation {
	return tournament.OptionalLocation{Present: true, Value: value}
}

func TestTournamentLocation(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		stored   tournament.Tournament
		location tournament.OptionalLocation
		wantCity *string
	}{
		{
			name:     "sets a location and trims the city",
			stored:   seeded("before", tournament.TournamentStatusPending),
			location: presentLocation(&tournament.LocationBody{Latitude: 42.3601, Longitude: -71.0589, City: "  Boston "}),
			wantCity: ptr("Boston"),
		},
		{
			name:     "an empty city in the location is stored as null",
			stored:   withPoint(seeded("before", tournament.TournamentStatusPending), 42.3601, -71.0589, "MA"),
			location: presentLocation(&tournament.LocationBody{Latitude: 42.3601, Longitude: -71.0589}),
			wantCity: nil,
		},
		{
			name:     "clearing the location clears the city",
			stored:   withPoint(seeded("before", tournament.TournamentStatusPending), 42.3601, -71.0589, "MA"),
			location: presentLocation(nil),
			wantCity: nil,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeTournamentRepository(tt.stored)
			out, err := tournament.NewTournamentService(repo, NewFakeTournamentUserRepository(Staff(tt.stored.ID)...), false).
				UpdateTournamentByID(CallerAdmin.Context(t.Context()), &tournament.TournamentUpdateInput{
					ID:   tt.stored.ID.String(),
					Body: tournament.TournamentUpdateBody{Location: tt.location},
				})

			require.NoError(t, err)
			assert.Equal(t, tt.wantCity, out.Body.City)
			assert.Equal(t, tt.wantCity, repo.Tournaments[tt.stored.ID].City)
		})
	}
}

func TestCreateTournamentStoresBlankLocationAsNull(t *testing.T) {
	t.Parallel()

	input := createInput("located", "")
	input.Body.Location = &tournament.LocationBody{Latitude: 42.3601, Longitude: -71.0589, City: "  "}

	out, err := tournament.NewTournamentService(NewFakeTournamentRepository(), NewFakeTournamentUserRepository(), false).
		CreateTournament(CallerAdmin.Context(t.Context()), input)

	require.NoError(t, err)
	assert.Nil(t, out.Body.City)
}

// The legacy top-level city field is a temporary compat shim for a frontend
// that still sends it; the service must accept it without a 422 but ignore it.
func TestCreateTournamentIgnoresTheLegacyCityField(t *testing.T) {
	t.Parallel()

	input := createInput("legacy city", "")
	input.Body.City = "Boston"

	out, err := tournament.NewTournamentService(NewFakeTournamentRepository(), NewFakeTournamentUserRepository(), false).
		CreateTournament(CallerAdmin.Context(t.Context()), input)

	require.NoError(t, err)
	assert.Nil(t, out.Body.City)
}

func withCity(row tournament.Tournament, city string) tournament.Tournament {
	row.City = &city

	return row
}

func withPoint(row tournament.Tournament, latitude, longitude float64, stateCode string) tournament.Tournament {
	row.Latitude = &latitude
	row.Longitude = &longitude
	row.StateCode = &stateCode

	return row
}

func TestCreateTournamentStoresAPickedLocation(t *testing.T) {
	t.Parallel()

	input := createInput("located", tournament.TournamentVisibilityPublic)
	input.Body.Location = &tournament.LocationBody{
		Latitude:  42.3601,
		Longitude: -71.0589,
		City:      "Boston",
		StateCode: "MA",
	}

	repo := NewFakeTournamentRepository()
	out, err := tournament.NewTournamentService(repo, NewFakeTournamentUserRepository(), false).
		CreateTournament(CallerAdmin.Context(t.Context()), input)

	require.NoError(t, err)
	assert.Equal(t, ptr("Boston"), out.Body.City)
	assert.Equal(t, ptr("MA"), out.Body.StateCode)
	assert.InDelta(t, 42.3601, *out.Body.Latitude, 0)
	assert.InDelta(t, -71.0589, *out.Body.Longitude, 0)
}

func TestLocationCityAndStateCodeAreOptional(t *testing.T) {
	t.Parallel()

	input := createInput("minimal point", tournament.TournamentVisibilityPublic)
	input.Body.Location = &tournament.LocationBody{Latitude: 42.3601, Longitude: -71.0589}

	out, err := tournament.NewTournamentService(NewFakeTournamentRepository(), NewFakeTournamentUserRepository(), false).
		CreateTournament(CallerAdmin.Context(t.Context()), input)

	require.NoError(t, err)
	assert.Nil(t, out.Body.City)
	assert.Nil(t, out.Body.StateCode)
	assert.InDelta(t, 42.3601, *out.Body.Latitude, 0)
	assert.InDelta(t, -71.0589, *out.Body.Longitude, 0)
}

func TestPatchReplacesAPickedLocation(t *testing.T) {
	t.Parallel()

	stored := withPoint(seeded("before", tournament.TournamentStatusPending), 42.3601, -71.0589, "MA")

	out, err := tournament.NewTournamentService(
		NewFakeTournamentRepository(stored), NewFakeTournamentUserRepository(Staff(stored.ID)...), false).
		UpdateTournamentByID(CallerAdmin.Context(t.Context()), &tournament.TournamentUpdateInput{
			ID: stored.ID.String(),
			Body: tournament.TournamentUpdateBody{
				Location: presentLocation(&tournament.LocationBody{
					Latitude:  41.8240,
					Longitude: -71.4128,
					City:      "Providence",
					StateCode: "RI",
				}),
			},
		})

	require.NoError(t, err)
	assert.InDelta(t, 41.8240, *out.Body.Latitude, 0)
	assert.InDelta(t, -71.4128, *out.Body.Longitude, 0)
	assert.Equal(t, ptr("Providence"), out.Body.City)
	assert.Equal(t, ptr("RI"), out.Body.StateCode)
}

func TestPatchClearsTheLocation(t *testing.T) {
	t.Parallel()

	stored := withPoint(seeded("before", tournament.TournamentStatusPending), 42.3601, -71.0589, "MA")
	stored.City = ptr("Boston")

	out, err := tournament.NewTournamentService(
		NewFakeTournamentRepository(stored), NewFakeTournamentUserRepository(Staff(stored.ID)...), false).
		UpdateTournamentByID(CallerAdmin.Context(t.Context()), &tournament.TournamentUpdateInput{
			ID:   stored.ID.String(),
			Body: tournament.TournamentUpdateBody{Location: presentLocation(nil)},
		})

	require.NoError(t, err)
	assert.Nil(t, out.Body.City)
	assert.Nil(t, out.Body.StateCode)
	assert.Nil(t, out.Body.Latitude)
	assert.Nil(t, out.Body.Longitude)
}

func TestListTournamentsByStateAndProximity(t *testing.T) {
	t.Parallel()

	// Real coordinates, so the distances the radii assert are the real ones:
	// Cambridge 2.8mi from Boston, Worcester 38.6, Providence 41.2, NYC 186.1.
	boston := withPoint(seeded("Boston Open", tournament.TournamentStatusPending), 42.3601, -71.0589, "MA")
	cambridge := withPoint(seeded("Cambridge Cup", tournament.TournamentStatusPending), 42.3736, -71.1097, "MA")
	worcester := withPoint(seeded("Worcester Open", tournament.TournamentStatusPending), 42.2626, -71.8023, "MA")
	providence := withPoint(seeded("Providence Classic", tournament.TournamentStatusPending), 41.8240, -71.4128, "RI")
	newYork := withPoint(seeded("New York Invitational", tournament.TournamentStatusPending), 40.7128, -74.0060, "NY")
	unplaced := withCity(seeded("Unplaced Open", tournament.TournamentStatusPending), "Toronto")

	const bostonPoint = "42.3601,-71.0589"

	tests := []struct {
		name      string
		input     *tournament.TournamentListInput
		wantNames []string
	}{
		{
			name:      "state keeps only that state",
			input:     &tournament.TournamentListInput{State: "MA"},
			wantNames: []string{"Boston Open", "Cambridge Cup", "Worcester Open"},
		},
		{
			name:      "a state with no tournaments is empty, not an error",
			input:     &tournament.TournamentListInput{State: "WY"},
			wantNames: []string{},
		},
		{
			name:      "a 25 mile radius reaches Cambridge only",
			input:     &tournament.TournamentListInput{Near: bostonPoint, RadiusMi: 25},
			wantNames: []string{"Boston Open", "Cambridge Cup"},
		},
		{
			name:      "a 50 mile radius reaches Worcester and Providence",
			input:     &tournament.TournamentListInput{Near: bostonPoint, RadiusMi: 50},
			wantNames: []string{"Boston Open", "Cambridge Cup", "Providence Classic", "Worcester Open"},
		},
		{
			name:      "the default radius of 100 miles still excludes New York",
			input:     &tournament.TournamentListInput{Near: bostonPoint},
			wantNames: []string{"Boston Open", "Cambridge Cup", "Providence Classic", "Worcester Open"},
		},
		{
			name:  "a 300 mile radius reaches New York",
			input: &tournament.TournamentListInput{Near: bostonPoint, RadiusMi: 300},
			wantNames: []string{
				"Boston Open", "Cambridge Cup", "New York Invitational", "Providence Classic", "Worcester Open",
			},
		},
		{
			name:      "state and radius narrow together",
			input:     &tournament.TournamentListInput{State: "MA", Near: bostonPoint, RadiusMi: 25},
			wantNames: []string{"Boston Open", "Cambridge Cup"},
		},
		{
			name:      "whitespace around the point is tolerated",
			input:     &tournament.TournamentListInput{Near: " 42.3601 , -71.0589 ", RadiusMi: 25},
			wantNames: []string{"Boston Open", "Cambridge Cup"},
		},
		{
			name:      "a lowercase state is upper-cased before matching",
			input:     &tournament.TournamentListInput{State: "ma"},
			wantNames: []string{"Boston Open", "Cambridge Cup", "Worcester Open"},
		},
		{
			name:  "no location filter returns everything, including tournaments with no point",
			input: &tournament.TournamentListInput{},
			wantNames: []string{
				"Boston Open", "Cambridge Cup", "New York Invitational", "Providence Classic",
				"Unplaced Open", "Worcester Open",
			},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeTournamentRepository(boston, cambridge, worcester, providence, newYork, unplaced)
			out, err := tournament.NewTournamentService(repo, NewFakeTournamentUserRepository(), false).
				ListTournaments(t.Context(), tt.input)

			require.NoError(t, err)
			names := make([]string, 0, len(out.Body.Data))
			for _, row := range out.Body.Data {
				names = append(names, row.Name)
			}
			assert.Equal(t, tt.wantNames, names)
			assert.Equal(t, int64(len(tt.wantNames)), out.Body.Total)
		})
	}
}

func TestListTournamentsRejectsAMalformedPoint(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		near       string
		wantDetail string
	}{
		{name: "no comma", near: "42.3601", wantDetail: `near must be "latitude,longitude"`},
		{name: "not a number", near: "north,west", wantDetail: "near latitude must be between -90 and 90"},
		{name: "latitude off the globe", near: "91,0", wantDetail: "near latitude must be between -90 and 90"},
		{name: "longitude off the globe", near: "0,181", wantDetail: "near longitude must be between -180 and 180"},
		{name: "NaN latitude", near: "NaN,0", wantDetail: "near latitude must be between -90 and 90"},
		{name: "NaN longitude", near: "0,NaN", wantDetail: "near longitude must be between -180 and 180"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			_, err := tournament.NewTournamentService(NewFakeTournamentRepository(), NewFakeTournamentUserRepository(), false).
				ListTournaments(t.Context(), &tournament.TournamentListInput{Near: tt.near})

			require.Error(t, err)
			status, detail := apiError(t, err)
			assert.Equal(t, http.StatusBadRequest, status)
			assert.Equal(t, tt.wantDetail, detail)
		})
	}
}

// Huma's min/max query validation uses ordinary comparisons, which NaN fails
// silently, so the service must reject it itself rather than pass it to BoundingBox.
func TestListTournamentsRejectsANonFiniteRadius(t *testing.T) {
	t.Parallel()

	_, err := tournament.NewTournamentService(NewFakeTournamentRepository(), NewFakeTournamentUserRepository(), false).
		ListTournaments(t.Context(), &tournament.TournamentListInput{Near: "0,0", RadiusMi: math.NaN()})

	require.Error(t, err)
	status, detail := apiError(t, err)
	assert.Equal(t, http.StatusBadRequest, status)
	assert.Equal(t, "radius_mi must be a finite number", detail)
}

// 0,0 is in the Atlantic and must be treated as a real point, not as "unset".
func TestListTournamentsAcceptsTheNullIsland(t *testing.T) {
	t.Parallel()

	atSea := withPoint(seeded("At Sea", tournament.TournamentStatusPending), 0, 0, "")
	boston := withPoint(seeded("Boston Open", tournament.TournamentStatusPending), 42.3601, -71.0589, "MA")

	out, err := tournament.NewTournamentService(
		NewFakeTournamentRepository(atSea, boston), NewFakeTournamentUserRepository(), false).
		ListTournaments(t.Context(), &tournament.TournamentListInput{Near: "0,0", RadiusMi: 10})

	require.NoError(t, err)
	require.Len(t, out.Body.Data, 1)
	assert.Equal(t, "At Sea", out.Body.Data[0].Name)
}

func TestListTournamentsByClub(t *testing.T) {
	t.Parallel()

	fall := withCity(seeded("Fall Open", tournament.TournamentStatusPending), "Boston")
	winter := withCity(seeded("Winter Classic", tournament.TournamentStatusPending), "Toronto")
	summer := withCity(seeded("Summer Invitational", tournament.TournamentStatusPending), "Paris")
	unplaced := seeded("Unplaced", tournament.TournamentStatusPending)

	tests := []struct {
		name      string
		input     *tournament.TournamentListInput
		wantNames []string
	}{
		{
			name:      "club matches a competitor's club in that tournament",
			input:     &tournament.TournamentListInput{Club: "Allez Fencing"},
			wantNames: []string{"Fall Open"},
		},
		{
			name:      "club is trimmed",
			input:     &tournament.TournamentListInput{Club: "  Tokyo Fencing Club "},
			wantNames: []string{"Summer Invitational"},
		},
		{
			name:      "a partial club matches fuzzily",
			input:     &tournament.TournamentListInput{Club: "allez"},
			wantNames: []string{"Fall Open"},
		},
		{
			name:      "an unknown club matches nothing",
			input:     &tournament.TournamentListInput{Club: "Nobody"},
			wantNames: []string{},
		},
		{
			name:      "no filter returns everything including tournaments with no city",
			input:     &tournament.TournamentListInput{},
			wantNames: []string{"Fall Open", "Summer Invitational", "Unplaced", "Winter Classic"},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeTournamentRepository(fall, winter, summer, unplaced)
			repo.Clubs = map[uuid.UUID][]string{
				fall.ID:   {"Allez Fencing"},
				winter.ID: {"Maple Blades"},
				summer.ID: {"Tokyo Fencing Club"},
			}

			out, err := tournament.NewTournamentService(repo, NewFakeTournamentUserRepository(), false).
				ListTournaments(t.Context(), tt.input)

			require.NoError(t, err)
			names := make([]string, 0, len(out.Body.Data))
			for _, row := range out.Body.Data {
				names = append(names, row.Name)
			}
			assert.Equal(t, tt.wantNames, names)
			assert.Equal(t, int64(len(tt.wantNames)), out.Body.Total)
		})
	}
}

func TestTournamentCreatorStaysAnAdmin(t *testing.T) {
	t.Parallel()

	tournamentID := uuid.New()
	creator := uuid.New()
	otherAdmin := uuid.New()

	setRole := func(userID uuid.UUID, role tournamentuser.TournamentUserRole) func(context.Context, tournament.TournamentService) error {
		return func(ctx context.Context, service tournament.TournamentService) error {
			_, err := service.UpdateTournamentUserRole(ctx, &tournament.TournamentUserUpdateRoleInput{
				TournamentID: tournamentID.String(),
				UserID:       userID.String(),
				Body:         tournament.TournamentUserUpdateRoleBody{Role: role},
			})
			return err
		}
	}
	remove := func(userID uuid.UUID) func(context.Context, tournament.TournamentService) error {
		return func(ctx context.Context, service tournament.TournamentService) error {
			_, err := service.RemoveTournamentUser(ctx, &tournament.TournamentUserRemoveInput{
				TournamentID: tournamentID.String(),
				UserID:       userID.String(),
			})
			return err
		}
	}

	tests := []struct {
		name     string
		call     func(context.Context, tournament.TournamentService) error
		target   uuid.UUID
		wantCode int                               // 0 means allowed
		wantRole tournamentuser.TournamentUserRole // the target's role afterwards; empty means removed
	}{
		{
			name: "refuses to demote the creator", call: setRole(creator, tournamentuser.TournamentUserRoleReferee),
			target: creator, wantCode: http.StatusConflict, wantRole: tournamentuser.TournamentUserRoleAdmin,
		},
		{
			name: "refuses to remove the creator", call: remove(creator),
			target: creator, wantCode: http.StatusConflict, wantRole: tournamentuser.TournamentUserRoleAdmin,
		},
		{
			name: "lets the creator be set to admin again", call: setRole(creator, tournamentuser.TournamentUserRoleAdmin),
			target: creator, wantRole: tournamentuser.TournamentUserRoleAdmin,
		},
		{
			name: "demotes an admin who is not the creator", call: setRole(otherAdmin, tournamentuser.TournamentUserRoleReferee),
			target: otherAdmin, wantRole: tournamentuser.TournamentUserRoleReferee,
		},
		{name: "removes an admin who is not the creator", call: remove(otherAdmin), target: otherAdmin},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			members := NewFakeTournamentUserRepository(append(Staff(tournamentID),
				seededMembership(tournamentID, creator, tournamentuser.TournamentUserRoleAdmin),
				seededMembership(tournamentID, otherAdmin, tournamentuser.TournamentUserRoleAdmin))...)
			service := tournament.NewTournamentService(
				NewFakeTournamentRepository(tournamentCreatedBy(tournamentID, creator)), members, false)

			err := tt.call(CallerAdmin.Context(t.Context()), service)

			if tt.wantCode == 0 {
				require.NoError(t, err)
			} else {
				status, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, status)
				assert.Equal(t, "the tournament's creator must stay an admin", detail)
			}

			membership, found := members.Memberships[keyOf(tournamentID, tt.target)]
			if tt.wantRole == "" {
				assert.False(t, found, "the target should no longer be a member")
				return
			}
			require.True(t, found, "the target should still be a member")
			assert.Equal(t, tt.wantRole, membership.Role)
		})
	}
}

func TestGetCallerTournamentRole(t *testing.T) {
	t.Parallel()

	stored := seeded("staffed", tournament.TournamentStatusPending)

	tests := []struct {
		name       string
		caller     Caller
		id         string
		repoErr    error
		wantStatus int
		wantDetail string
		wantRole   *tournamentuser.TournamentUserRole
	}{
		{
			name:     "an admin gets admin",
			caller:   CallerAdmin,
			id:       stored.ID.String(),
			wantRole: ptr(tournamentuser.TournamentUserRoleAdmin),
		},
		{
			name:     "a referee gets referee",
			caller:   CallerReferee,
			id:       stored.ID.String(),
			wantRole: ptr(tournamentuser.TournamentUserRoleReferee),
		},
		{name: "a stranger gets null", caller: CallerStranger, id: stored.ID.String()},
		{name: "an unknown tournament gives null", caller: CallerAdmin, id: uuid.New().String()},
		{name: "a signed-out caller gets null", caller: CallerAnonymous, id: stored.ID.String()},
		{
			name:       "a malformed id is a bad request",
			caller:     CallerAdmin,
			id:         "not-a-uuid",
			wantStatus: http.StatusBadRequest,
		},
		{
			name:       "a membership failure is a server error",
			caller:     CallerAdmin,
			id:         stored.ID.String(),
			repoErr:    errors.New("connection refused"),
			wantStatus: http.StatusInternalServerError,
			wantDetail: "internal server error",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			members := NewFakeTournamentUserRepository(Staff(stored.ID)...)
			members.Err = tt.repoErr

			out, err := tournament.NewTournamentService(NewFakeTournamentRepository(stored), members, false).
				GetCallerTournamentRole(tt.caller.Context(t.Context()), &tournament.TournamentIDInput{ID: tt.id})

			if tt.wantStatus != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantStatus, code)
				if tt.wantDetail != "" {
					assert.Equal(t, tt.wantDetail, detail)
				}
				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.wantRole, out.Body.Role)
		})
	}
}

func TestListTournamentsMine(t *testing.T) {
	t.Parallel()

	administered := seeded("administered", tournament.TournamentStatusPending)
	refereed := seeded("refereed", tournament.TournamentStatusActive)
	theirs := seeded("theirs", tournament.TournamentStatusPending)
	// Created before creators got an admin row, so only created_by ties it to the caller.
	legacy := seeded("legacy", tournament.TournamentStatusPending)
	legacy.CreatedBy = TestAdminID
	memberships := []tournamentuser.TournamentUser{
		seededMembership(administered.ID, TestAdminID, tournamentuser.TournamentUserRoleAdmin),
		seededMembership(refereed.ID, TestAdminID, tournamentuser.TournamentUserRoleReferee),
		seededMembership(theirs.ID, TestStrangerID, tournamentuser.TournamentUserRoleAdmin),
	}

	// wantRoles holds the caller's role in each listed tournament, "" for none.
	tests := []struct {
		name      string
		caller    Caller
		input     *tournament.TournamentListInput
		wantNames []string
		wantRoles []string
		wantCode  int
	}{
		{
			name:      "mine lists what the caller is staff in or created, with their role",
			caller:    CallerAdmin,
			input:     &tournament.TournamentListInput{Mine: true},
			wantNames: []string{"administered", "legacy", "refereed"},
			wantRoles: []string{"admin", "", "referee"},
		},
		{
			name:      "another user sees only theirs",
			caller:    CallerStranger,
			input:     &tournament.TournamentListInput{Mine: true},
			wantNames: []string{"theirs"},
			wantRoles: []string{"admin"},
		},
		{
			name:      "combines with the status filter",
			caller:    CallerAdmin,
			input:     &tournament.TournamentListInput{Mine: true, Status: tournament.TournamentStatusActive},
			wantNames: []string{"refereed"},
			wantRoles: []string{"referee"},
		},
		{
			name:      "without mine everything is listed, with a role only where the caller has one",
			caller:    CallerAdmin,
			input:     &tournament.TournamentListInput{},
			wantNames: []string{"administered", "legacy", "refereed", "theirs"},
			wantRoles: []string{"admin", "", "referee", ""},
		},
		{
			name:      "anonymous without mine lists with no roles",
			caller:    CallerAnonymous,
			input:     &tournament.TournamentListInput{},
			wantNames: []string{"administered", "legacy", "refereed", "theirs"},
			wantRoles: []string{"", "", "", ""},
		},
		{
			name:     "anonymous with mine is forbidden",
			caller:   CallerAnonymous,
			input:    &tournament.TournamentListInput{Mine: true},
			wantCode: http.StatusForbidden,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			members := NewFakeTournamentUserRepository(memberships...)
			repo := NewFakeTournamentRepository(administered, refereed, theirs, legacy)
			repo.Members = members
			service := tournament.NewTournamentService(repo, members, false)

			out, err := service.ListTournaments(tt.caller.Context(t.Context()), tt.input)

			if tt.wantCode != 0 {
				status, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, status)
				assert.Equal(t, "sign in to see your tournaments", detail)
				return
			}
			require.NoError(t, err)
			names := make([]string, 0, len(out.Body.Data))
			roles := make([]string, 0, len(out.Body.Data))
			for _, row := range out.Body.Data {
				names = append(names, row.Name)
				role := ""
				if row.Role != nil {
					role = string(*row.Role)
				}
				roles = append(roles, role)
			}
			assert.Equal(t, tt.wantNames, names)
			assert.Equal(t, tt.wantRoles, roles)
			assert.Equal(t, int64(len(tt.wantNames)), out.Body.Total)
		})
	}
}

func TestTournamentVenueAndAuthority(t *testing.T) {
	t.Parallel()

	withDetails := seeded("before", tournament.TournamentStatusPending)
	withDetails.Venue = ptr("Old Gym")
	withDetails.SanctioningAuthority = ptr(tournament.TournamentSanctioningAuthorityNCAA)

	tests := []struct {
		name          string
		body          tournament.TournamentUpdateBody
		wantVenue     *string
		wantAuthority *tournament.TournamentSanctioningAuthority
		wantCode      int
	}{
		{
			name:          "sets both and trims the venue",
			body:          tournament.TournamentUpdateBody{Venue: ptr("  Main Hall "), SanctioningAuthority: ptr(tournament.TournamentSanctioningAuthorityUSFA)},
			wantVenue:     ptr("Main Hall"),
			wantAuthority: ptr(tournament.TournamentSanctioningAuthorityUSFA),
		},
		{
			name:          "an empty venue clears it and leaves the authority",
			body:          tournament.TournamentUpdateBody{Venue: ptr("")},
			wantVenue:     nil,
			wantAuthority: ptr(tournament.TournamentSanctioningAuthorityNCAA),
		},
		{
			name:          "only an authority counts as a field",
			body:          tournament.TournamentUpdateBody{SanctioningAuthority: ptr(tournament.TournamentSanctioningAuthorityUSACFC)},
			wantVenue:     ptr("Old Gym"),
			wantAuthority: ptr(tournament.TournamentSanctioningAuthorityUSACFC),
		},
		{
			name:          "an empty authority clears it and leaves the venue",
			body:          tournament.TournamentUpdateBody{SanctioningAuthority: ptr(tournament.TournamentSanctioningAuthority(""))},
			wantVenue:     ptr("Old Gym"),
			wantAuthority: nil,
		},
		{
			name:     "rejects an unknown authority",
			body:     tournament.TournamentUpdateBody{SanctioningAuthority: ptr(tournament.TournamentSanctioningAuthority("nope"))},
			wantCode: http.StatusBadRequest,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeTournamentRepository(withDetails)
			out, err := tournament.NewTournamentService(repo, NewFakeTournamentUserRepository(Staff(withDetails.ID)...), false).
				UpdateTournamentByID(CallerAdmin.Context(t.Context()),
					&tournament.TournamentUpdateInput{ID: withDetails.ID.String(), Body: tt.body})

			if tt.wantCode != 0 {
				status, _ := apiError(t, err)
				assert.Equal(t, tt.wantCode, status)
				return
			}
			require.NoError(t, err)
			assert.Equal(t, tt.wantVenue, out.Body.Venue)
			assert.Equal(t, tt.wantAuthority, out.Body.SanctioningAuthority)
			assert.Equal(t, tt.wantVenue, repo.Tournaments[withDetails.ID].Venue)
			assert.Equal(t, tt.wantAuthority, repo.Tournaments[withDetails.ID].SanctioningAuthority)
		})
	}
}

func TestCreateTournamentStoresVenueAndAuthority(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name          string
		venue         string
		authority     *tournament.TournamentSanctioningAuthority
		wantVenue     *string
		wantAuthority *tournament.TournamentSanctioningAuthority
		wantCode      int
	}{
		{name: "stores a trimmed venue and the authority", venue: " Main Hall ", authority: ptr(tournament.TournamentSanctioningAuthorityASA),
			wantVenue: ptr("Main Hall"), wantAuthority: ptr(tournament.TournamentSanctioningAuthorityASA)},
		{name: "a blank venue and no authority become null", venue: "  "},
		{name: "an empty authority becomes null", authority: ptr(tournament.TournamentSanctioningAuthority(""))},
		{name: "rejects an unknown authority", authority: ptr(tournament.TournamentSanctioningAuthority("nope")), wantCode: http.StatusBadRequest},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			input := createInput("n", "")
			input.Body.Venue = tt.venue
			input.Body.SanctioningAuthority = tt.authority

			out, err := tournament.NewTournamentService(NewFakeTournamentRepository(), NewFakeTournamentUserRepository(), false).
				CreateTournament(CallerAdmin.Context(t.Context()), input)

			if tt.wantCode != 0 {
				status, _ := apiError(t, err)
				assert.Equal(t, tt.wantCode, status)
				return
			}
			require.NoError(t, err)
			assert.Equal(t, tt.wantVenue, out.Body.Venue)
			assert.Equal(t, tt.wantAuthority, out.Body.SanctioningAuthority)
		})
	}
}
