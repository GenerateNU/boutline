package test

import (
	"net/http"
	"testing"
	"time"

	"boutline/internal/features/demo"
	"boutline/internal/features/tournamentuser"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const (
	adminRole   = tournamentuser.TournamentUserRoleAdmin
	refereeRole = tournamentuser.TournamentUserRoleReferee
)

func newTournamentService(repo *FakeDemoTournamentRepository) demo.DemoTournamentService {
	return demo.NewDemoTournamentService(repo, func() time.Time { return TestNow })
}

func TestGetDemoTournament(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		role       tournamentuser.TournamentUserRole
		signedOut  bool
		unknownID  bool
		wantStatus int
		wantReset  bool
	}{
		{name: "an admin may reset", role: adminRole, wantReset: true},
		{name: "a referee may not reset", role: refereeRole},
		{name: "signed out is refused", role: adminRole, signedOut: true, wantStatus: http.StatusForbidden},
		{name: "not a demo or not staff is not found", role: adminRole, unknownID: true, wantStatus: http.StatusNotFound},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			row := DemoRow(tt.role)
			repo := NewFakeDemoTournamentRepository(row)
			ctx := SignedIn(t.Context())
			if tt.signedOut {
				ctx = t.Context()
			}
			id := row.TournamentID.String()
			if tt.unknownID {
				id = DemoRow(adminRole).TournamentID.String()
			}

			out, err := newTournamentService(repo).GetDemoTournament(ctx, &demo.DemoTournamentInput{ID: id})

			if tt.wantStatus != 0 {
				status, _ := apiError(t, err)
				assert.Equal(t, tt.wantStatus, status)

				return
			}
			require.NoError(t, err)
			assert.Equal(t, tt.wantReset, out.Body.CanReset)
			assert.Equal(t, row.Code, out.Body.Code)
			assert.Equal(t, TestRefereeEmail, out.Body.RefereeEmail)
			assert.Equal(t, demo.StoryStageSetup, out.Body.Stage)
		})
	}
}

func TestGetDemoTournamentFollowsTheStory(t *testing.T) {
	t.Parallel()

	row := DemoRow(adminRole)
	repo := NewFakeDemoTournamentRepository(row)
	round := 2
	next := demo.NextBout{BoutID: row.EventID, RoundSize: &round}
	repo.Snapshot = demo.StorySnapshot{EventStatus: "active", TableauBouts: 15, NextTableauBout: &next}

	out, err := newTournamentService(repo).GetDemoTournament(SignedIn(t.Context()), &demo.DemoTournamentInput{ID: row.TournamentID.String()})

	require.NoError(t, err)
	assert.Equal(t, demo.StoryStageFinal, out.Body.Stage)
	assert.Equal(t, row.EventID.String(), out.Body.Focus.BoutID)
	assert.Empty(t, out.Body.Focus.PoolID)
}

func TestResetDemoTournament(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		role       tournamentuser.TournamentUserRole
		signedOut  bool
		unknownID  bool
		wantStatus int
		wantDetail string
	}{
		{name: "an admin resets in place", role: adminRole},
		{name: "a referee is refused", role: refereeRole, wantStatus: http.StatusForbidden, wantDetail: "only the tournament's admins can reset a demo"},
		{name: "signed out is refused", role: adminRole, signedOut: true, wantStatus: http.StatusForbidden},
		{name: "not a demo or not staff is not found", role: adminRole, unknownID: true, wantStatus: http.StatusNotFound},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			row := DemoRow(tt.role)
			repo := NewFakeDemoTournamentRepository(row)
			ctx := SignedIn(t.Context())
			if tt.signedOut {
				ctx = t.Context()
			}
			id := row.TournamentID.String()
			if tt.unknownID {
				id = DemoRow(adminRole).TournamentID.String()
			}

			out, err := newTournamentService(repo).ResetDemoTournament(ctx, &demo.ResetDemoInput{
				ID: id, Body: demo.ResetDemoBody{Scenario: demo.ScenarioPoolsOneLeft},
			})

			if tt.wantStatus != 0 {
				status, detail := apiError(t, err)
				assert.Equal(t, tt.wantStatus, status)
				if tt.wantDetail != "" {
					assert.Equal(t, tt.wantDetail, detail)
				}
				assert.Empty(t, repo.Resets)

				return
			}
			require.NoError(t, err)
			require.Len(t, repo.Resets, 1)
			plan := repo.Resets[0]
			assert.Equal(t, row.TournamentID, plan.Tournament.ID)
			assert.Equal(t, row.EventID, plan.Event.ID)
			assert.Empty(t, plan.Tournament.Memberships)
			assert.Equal(t, demo.ScenarioPoolsOneLeft, plan.Scenario)
			assert.Equal(t, row.TournamentID.String(), out.Body.TournamentID)
			assert.Equal(t, "ABC123", out.Body.Code)
			assert.Equal(t, "Demo · Last pool bout · ABC123", out.Body.Name)
			assert.Equal(t, TestRefereeEmail, out.Body.RefereeEmail)
			assert.NotEmpty(t, out.Body.Focus.BoutID)
		})
	}
}
