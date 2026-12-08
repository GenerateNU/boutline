package test

import (
	"net/http"
	"testing"
	"time"

	"boutline/internal/features/demo"
	"boutline/internal/features/tournamentuser"

	"github.com/danielgtaylor/huma/v2"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func newService(repo *FakeDemoRepository) demo.DemoService {
	return demo.NewDemoService(repo, func() time.Time { return TestNow })
}

func apiError(t *testing.T, err error) (int, string) {
	t.Helper()

	var model *huma.ErrorModel
	require.ErrorAs(t, err, &model)

	return model.Status, model.Detail
}

const refereeRefusal = "the referee must be your own account or a seeded demo account"

func input(scenario demo.Scenario, email string) *demo.ScenarioInput {
	return &demo.ScenarioInput{Body: demo.ScenarioBody{Scenario: scenario, RefereeEmail: email}}
}

func TestCreateScenario(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		input      *demo.ScenarioInput
		signedOut  bool
		repo       func(*FakeDemoRepository)
		wantStatus int
		wantDetail string
		wantEmail  string
		wantRoles  map[string]tournamentuser.TournamentUserRole
		wantTries  int
	}{
		{
			name:      "adds the referee account as a referee",
			input:     input(demo.ScenarioCreated, " Jordan.Lee@Boutline.dev "),
			wantEmail: TestRefereeEmail,
			wantRoles: map[string]tournamentuser.TournamentUserRole{
				TestAdminID.String():   tournamentuser.TournamentUserRoleAdmin,
				TestRefereeID.String(): tournamentuser.TournamentUserRoleReferee,
			},
			wantTries: 1,
		},
		{
			name:      "the caller as referee keeps only the admin membership",
			input:     input(demo.ScenarioCreated, TestAdminEmail),
			wantEmail: TestAdminEmail,
			wantRoles: map[string]tournamentuser.TournamentUserRole{
				TestAdminID.String(): tournamentuser.TournamentUserRoleAdmin,
			},
			wantTries: 1,
		},
		{
			name:       "an unknown email in the demo domain is a bad request",
			input:      input(demo.ScenarioCreated, "nobody@boutline.dev"),
			wantStatus: http.StatusBadRequest,
			wantDetail: refereeRefusal,
		},
		{
			name:       "someone else's account that isn't a seeded demo account is refused the same way",
			input:      input(demo.ScenarioCreated, TestOutsiderEmail),
			wantStatus: http.StatusBadRequest,
			wantDetail: refereeRefusal,
		},
		{
			name:       "a caller who is not signed in is refused",
			input:      input(demo.ScenarioCreated, TestRefereeEmail),
			signedOut:  true,
			wantStatus: http.StatusForbidden,
			wantDetail: "sign in to create a demo scenario",
		},
		{
			name:      "a taken join code is retried with a new one",
			input:     input(demo.ScenarioCreated, TestRefereeEmail),
			repo:      func(r *FakeDemoRepository) { r.Collisions = 2 },
			wantEmail: TestRefereeEmail,
			wantRoles: map[string]tournamentuser.TournamentUserRole{
				TestAdminID.String():   tournamentuser.TournamentUserRoleAdmin,
				TestRefereeID.String(): tournamentuser.TournamentUserRoleReferee,
			},
			wantTries: 3,
		},
		{
			name:       "gives up after five taken join codes",
			input:      input(demo.ScenarioCreated, TestRefereeEmail),
			repo:       func(r *FakeDemoRepository) { r.Collisions = 99 },
			wantStatus: http.StatusInternalServerError,
			wantTries:  5,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeDemoRepository()
			if tt.repo != nil {
				tt.repo(repo)
			}
			ctx := SignedIn(t.Context())
			if tt.signedOut {
				ctx = t.Context()
			}

			out, err := newService(repo).CreateScenario(ctx, tt.input)

			assert.Len(t, repo.Attempts, tt.wantTries)
			if tt.wantStatus != 0 {
				status, detail := apiError(t, err)
				assert.Equal(t, tt.wantStatus, status)
				if tt.wantDetail != "" {
					assert.Equal(t, tt.wantDetail, detail)
				}
				assert.Empty(t, repo.Created)

				return
			}
			require.NoError(t, err)
			require.Len(t, repo.Created, 1)

			plan := repo.Created[0]
			assert.Equal(t, repo.Attempts[len(repo.Attempts)-1], out.Body.Code, "the response carries the code that was written")
			assert.Equal(t, plan.Tournament.ID.String(), out.Body.TournamentID)
			assert.Equal(t, plan.Event.ID.String(), out.Body.EventID)
			assert.Equal(t, tt.wantEmail, out.Body.RefereeEmail)
			assert.Equal(t, TestAdminID, plan.Tournament.CreatedBy)

			roles := map[string]tournamentuser.TournamentUserRole{}
			for _, m := range plan.Tournament.Memberships {
				roles[m.UserID.String()] = m.Role
			}
			assert.Equal(t, tt.wantRoles, roles)
		})
	}
}

func TestCreateScenarioReportsFocusAsStrings(t *testing.T) {
	t.Parallel()

	tests := []struct {
		scenario           demo.Scenario
		wantPool, wantBout bool
	}{
		{demo.ScenarioCreated, false, false},
		{demo.ScenarioPoolsStarted, true, true},
		{demo.ScenarioDEFinal, false, true},
	}
	for _, tt := range tests {
		t.Run(string(tt.scenario), func(t *testing.T) {
			t.Parallel()

			repo := NewFakeDemoRepository()
			out, err := newService(repo).CreateScenario(SignedIn(t.Context()), input(tt.scenario, TestRefereeEmail))
			require.NoError(t, err)

			plan := repo.Created[0]
			if tt.wantPool {
				assert.Equal(t, plan.Focus.PoolID.String(), out.Body.Focus.PoolID)
			} else {
				assert.Empty(t, out.Body.Focus.PoolID)
			}
			if tt.wantBout {
				assert.Equal(t, plan.Focus.BoutID.String(), out.Body.Focus.BoutID)
			} else {
				assert.Empty(t, out.Body.Focus.BoutID)
			}
		})
	}
}
