package test

import (
	"net/http"
	"testing"

	"boutline/internal/features/demo"

	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func newTestAPI(t *testing.T) (humatest.TestAPI, *FakeDemoRepository) {
	t.Helper()

	repo := NewFakeDemoRepository()
	_, api := humatest.New(t)
	demo.RegisterDemoService(api, newService(repo))

	return api, repo
}

func TestCreateScenarioEndpoint(t *testing.T) {
	t.Parallel()

	api, repo := newTestAPI(t)
	resp := api.PostCtx(SignedIn(t.Context()), "/api/v1/demo/scenarios", map[string]any{"scenario": "pools_started"})

	require.Equal(t, http.StatusCreated, resp.Code, "body: %s", resp.Body)
	plan := repo.Created[0]
	assert.JSONEq(t, `{
		"tournament_id": "`+plan.Tournament.ID.String()+`",
		"event_id": "`+plan.Event.ID.String()+`",
		"code": "`+plan.Tournament.Code+`",
		"name": "Demo · Pools underway · `+plan.Tournament.Code+`",
		"referee_email": "jordan.lee@boutline.dev",
		"focus": {"pool_id": "`+plan.Focus.PoolID.String()+`", "bout_id": "`+plan.Focus.BoutID.String()+`"}
	}`, resp.Body.String())
}

func TestCreateScenarioEndpointRejectsBadBodies(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		body       map[string]any
		wantStatus int
	}{
		{"fresh is not a server scenario", map[string]any{"scenario": "fresh"}, http.StatusUnprocessableEntity},
		{"a scenario is required", map[string]any{}, http.StatusUnprocessableEntity},
		{"an unknown referee email is a bad request", map[string]any{"scenario": "created", "referee_email": "who@boutline.dev"}, http.StatusBadRequest},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			api, repo := newTestAPI(t)
			resp := api.PostCtx(SignedIn(t.Context()), "/api/v1/demo/scenarios", tt.body)

			assert.Equal(t, tt.wantStatus, resp.Code, "body: %s", resp.Body)
			assert.Empty(t, repo.Created)
		})
	}
}
