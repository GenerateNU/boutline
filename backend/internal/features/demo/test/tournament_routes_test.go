package test

import (
	"net/http"
	"testing"

	"boutline/internal/features/demo"
	"boutline/internal/features/tournamentuser"

	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const demoTournamentsRoute = "/api/v1/demo/tournaments"

func newTournamentTestAPI(t *testing.T, role tournamentuser.TournamentUserRole) (humatest.TestAPI, demo.DemoTournamentRow, *FakeDemoTournamentRepository) {
	t.Helper()

	row := DemoRow(role)
	repo := NewFakeDemoTournamentRepository(row)
	_, api := humatest.New(t)
	demo.RegisterDemoTournamentService(api, newTournamentService(repo))

	return api, row, repo
}

func TestListDemoTournamentsEndpoint(t *testing.T) {
	t.Parallel()

	api, row, _ := newTournamentTestAPI(t, refereeRole)
	resp := api.GetCtx(SignedIn(t.Context()), demoTournamentsRoute)

	require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)
	assert.JSONEq(t, `{
		"data": [{
			"tournament_id": "`+row.TournamentID.String()+`",
			"event_id": "`+row.EventID.String()+`",
			"code": "ABC123",
			"name": "Demo · Not started · ABC123",
			"referee_email": "jordan.lee@boutline.dev",
			"created_at": "2026-12-07T12:00:00Z"
		}],
		"total": 1, "limit": 5, "offset": 0
	}`, resp.Body.String())
}

func TestListDemoTournamentsEndpointRefusals(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		query      string
		signedOut  bool
		wantStatus int
	}{
		{"signed out", "", true, http.StatusForbidden},
		{"limit above 20", "?limit=21", false, http.StatusUnprocessableEntity},
		{"limit below 1", "?limit=0", false, http.StatusUnprocessableEntity},
		{"negative offset", "?offset=-1", false, http.StatusUnprocessableEntity},
		{"limit of 20", "?limit=20", false, http.StatusOK},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			api, _, _ := newTournamentTestAPI(t, adminRole)
			ctx := SignedIn(t.Context())
			if tt.signedOut {
				ctx = t.Context()
			}

			assert.Equal(t, tt.wantStatus, api.GetCtx(ctx, demoTournamentsRoute+tt.query).Code)
		})
	}
}

func TestGetDemoTournamentEndpoint(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name      string
		role      tournamentuser.TournamentUserRole
		wantReset string
	}{
		{"an admin can reset", adminRole, "true"},
		{"a referee cannot", refereeRole, "false"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			api, row, _ := newTournamentTestAPI(t, tt.role)
			resp := api.GetCtx(SignedIn(t.Context()), demoTournamentsRoute+"/"+row.TournamentID.String())

			require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)
			assert.JSONEq(t, `{
				"tournament_id": "`+row.TournamentID.String()+`",
				"event_id": "`+row.EventID.String()+`",
				"code": "ABC123",
				"name": "Demo · Not started · ABC123",
				"referee_email": "jordan.lee@boutline.dev",
				"created_at": "2026-12-07T12:00:00Z",
				"stage": "setup",
				"focus": {},
				"can_reset": `+tt.wantReset+`
			}`, resp.Body.String())
		})
	}
}

func TestDemoTournamentEndpointsRefuse(t *testing.T) {
	t.Parallel()

	other := DemoRow(adminRole).TournamentID.String()
	tests := []struct {
		name       string
		method     string
		role       tournamentuser.TournamentUserRole
		signedOut  bool
		path       string // empty means the demo's own id
		body       map[string]any
		wantStatus int
	}{
		{"get signed out", http.MethodGet, adminRole, true, "", nil, http.StatusForbidden},
		{"get not a demo", http.MethodGet, adminRole, false, other, nil, http.StatusNotFound},
		{"get a bad id", http.MethodGet, adminRole, false, "nope", nil, http.StatusUnprocessableEntity},
		{"put signed out", http.MethodPut, adminRole, true, "", map[string]any{"scenario": "created"}, http.StatusForbidden},
		{"put not a demo", http.MethodPut, adminRole, false, other, map[string]any{"scenario": "created"}, http.StatusNotFound},
		{"put as a referee", http.MethodPut, refereeRole, false, "", map[string]any{"scenario": "created"}, http.StatusForbidden},
		{"put an unknown scenario", http.MethodPut, adminRole, false, "", map[string]any{"scenario": "fresh"}, http.StatusUnprocessableEntity},
		{"put no scenario", http.MethodPut, adminRole, false, "", map[string]any{}, http.StatusUnprocessableEntity},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			api, row, repo := newTournamentTestAPI(t, tt.role)
			ctx := SignedIn(t.Context())
			if tt.signedOut {
				ctx = t.Context()
			}
			id := tt.path
			if id == "" {
				id = row.TournamentID.String()
			}
			url := demoTournamentsRoute + "/" + id

			if tt.method == http.MethodGet {
				assert.Equal(t, tt.wantStatus, api.GetCtx(ctx, url).Code)
			} else {
				assert.Equal(t, tt.wantStatus, api.PutCtx(ctx, url+"/scenario", tt.body).Code)
			}
			assert.Empty(t, repo.Resets)
		})
	}
}

func TestResetDemoTournamentEndpoint(t *testing.T) {
	t.Parallel()

	api, row, repo := newTournamentTestAPI(t, adminRole)
	resp := api.PutCtx(SignedIn(t.Context()), demoTournamentsRoute+"/"+row.TournamentID.String()+"/scenario", map[string]any{"scenario": "de_final"})

	require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)
	plan := repo.Resets[0]
	assert.JSONEq(t, `{
		"tournament_id": "`+row.TournamentID.String()+`",
		"event_id": "`+row.EventID.String()+`",
		"code": "ABC123",
		"name": "Demo · Final to fence · ABC123",
		"referee_email": "jordan.lee@boutline.dev",
		"focus": {"bout_id": "`+plan.Focus.BoutID.String()+`"}
	}`, resp.Body.String())
}
