package test

import (
	"encoding/json"
	"net/http"
	"testing"

	"boutline/internal/features/poolstage"

	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func newTestAPI(t *testing.T, repo *FakePoolStageRepository, events *FakeEventLookup) humatest.TestAPI {
	t.Helper()

	_, api := humatest.New(t)
	poolstage.RegisterPoolStageService(api, poolstage.NewPoolStageService(repo, events, NewTestMemberships(), NewTestMemberships()))

	return api
}

func decodeBody(t *testing.T, raw []byte) map[string]any {
	t.Helper()

	var body map[string]any
	require.NoError(t, json.Unmarshal(raw, &body))

	return body
}

var forbiddenCallers = []struct {
	name   string
	caller Caller
}{
	{"refuses a caller with no session", CallerNone},
	{"refuses a caller outside the tournament", CallerNonMember},
	{"refuses a referee", CallerReferee},
}

func TestCreateEndpoint(t *testing.T) {
	t.Parallel()

	parent := seededEvent()

	tests := []struct {
		name       string
		body       map[string]any
		caller     Caller
		wantStatus int
		wantFields map[string]any
	}{
		{
			name: "creates a pool stage and echoes the stored row",
			body: map[string]any{
				"event_id":                parent.ID.String(),
				"max_competitor_per_pool": 6,
			},
			wantStatus: http.StatusCreated,
			wantFields: map[string]any{
				"event_id":                parent.ID.String(),
				"max_competitor_per_pool": float64(6),
				"status":                  "upcoming",
			},
		},
		{
			name:       "rejects a missing max_competitor_per_pool before the handler runs",
			body:       map[string]any{"event_id": parent.ID.String()},
			wantStatus: http.StatusUnprocessableEntity,
		},
		{
			name: "rejects a pool size below four before the handler runs",
			body: map[string]any{
				"event_id":                parent.ID.String(),
				"max_competitor_per_pool": 3,
			},
			wantStatus: http.StatusUnprocessableEntity,
		},
		{
			name:       "refuses a caller with no session",
			body:       map[string]any{"event_id": parent.ID.String(), "max_competitor_per_pool": 6},
			caller:     CallerNone,
			wantStatus: http.StatusForbidden,
		},
		{
			name:       "refuses a caller outside the tournament",
			body:       map[string]any{"event_id": parent.ID.String(), "max_competitor_per_pool": 6},
			caller:     CallerNonMember,
			wantStatus: http.StatusForbidden,
		},
		{
			name:       "refuses a referee",
			body:       map[string]any{"event_id": parent.ID.String(), "max_competitor_per_pool": 6},
			caller:     CallerReferee,
			wantStatus: http.StatusForbidden,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakePoolStageRepository()
			resp := newTestAPI(t, repo, NewFakeEventLookup(parent)).
				PostCtx(tt.caller.Context(t.Context()), "/api/v1/pool-stages", tt.body)

			require.Equal(t, tt.wantStatus, resp.Code, "body: %s", resp.Body)
			if tt.wantStatus == http.StatusForbidden {
				assert.Empty(t, repo.PoolStages)
			}

			body := decodeBody(t, resp.Body.Bytes())
			for field, want := range tt.wantFields {
				assert.Equal(t, want, body[field])
			}
		})
	}
}

func TestListEndpoint(t *testing.T) {
	t.Parallel()

	eventID := uuid.New()
	seed := []poolstage.PoolStage{
		seededPoolStage(poolstage.PoolStageStatusUpcoming, eventID),
		seededPoolStage(poolstage.PoolStageStatusActive, eventID),
	}

	t.Run("returns a page and the unpaged total", func(t *testing.T) {
		t.Parallel()

		resp := newTestAPI(t, NewFakePoolStageRepository(seed...), NewFakeEventLookup()).
			Get("/api/v1/pool-stages?limit=1")

		require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)

		body := decodeBody(t, resp.Body.Bytes())
		assert.Len(t, body["data"], 1)
		assert.InDelta(t, 2, body["total"], 0)
		assert.InDelta(t, 1, body["limit"], 0)
	})

	t.Run("filters by event_id and status", func(t *testing.T) {
		t.Parallel()

		resp := newTestAPI(t, NewFakePoolStageRepository(seed...), NewFakeEventLookup()).
			Get("/api/v1/pool-stages?event_id=" + eventID.String() + "&status=active")

		require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)

		body := decodeBody(t, resp.Body.Bytes())
		assert.InDelta(t, 1, body["total"], 0)
	})

	t.Run("rejects a status outside the enum", func(t *testing.T) {
		t.Parallel()

		resp := newTestAPI(t, NewFakePoolStageRepository(seed...), NewFakeEventLookup()).
			Get("/api/v1/pool-stages?status=nope")

		assert.Equal(t, http.StatusUnprocessableEntity, resp.Code)
	})
}

func TestGetAndUpdateEndpoint(t *testing.T) {
	t.Parallel()

	stored := seededPoolStage(poolstage.PoolStageStatusUpcoming, uuid.New())
	base := "/api/v1/pool-stages/"

	t.Run("returns the stored pool stage", func(t *testing.T) {
		t.Parallel()

		resp := newTestAPI(t, NewFakePoolStageRepository(stored), NewFakeEventLookup()).Get(base + stored.ID.String())

		require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)
	})

	t.Run("patches only the fields present in the body", func(t *testing.T) {
		t.Parallel()

		resp := newTestAPI(t, NewFakePoolStageRepository(stored), NewFakeEventLookup()).
			PatchCtx(CallerAdmin.Context(t.Context()), base+stored.ID.String(), map[string]any{"max_competitor_per_pool": 4})

		require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)

		body := decodeBody(t, resp.Body.Bytes())
		assert.InDelta(t, 4, body["max_competitor_per_pool"], 0)
	})

	t.Run("rejects a pool size below four before the handler runs", func(t *testing.T) {
		t.Parallel()

		resp := newTestAPI(t, NewFakePoolStageRepository(stored), NewFakeEventLookup()).
			PatchCtx(CallerAdmin.Context(t.Context()), base+stored.ID.String(), map[string]any{"max_competitor_per_pool": 3})

		assert.Equal(t, http.StatusUnprocessableEntity, resp.Code)
	})
}

func TestUpdateEndpointRefusesNonAdmins(t *testing.T) {
	t.Parallel()

	stored := seededPoolStage(poolstage.PoolStageStatusUpcoming, uuid.New())

	for _, tt := range forbiddenCallers {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakePoolStageRepository(stored)
			resp := newTestAPI(t, repo, NewFakeEventLookup()).PatchCtx(
				tt.caller.Context(t.Context()), "/api/v1/pool-stages/"+stored.ID.String(),
				map[string]any{"max_competitor_per_pool": 4})

			assert.Equal(t, http.StatusForbidden, resp.Code, "body: %s", resp.Body)
			assert.Equal(t, stored.MaxCompetitorPerPool, repo.PoolStages[stored.ID].MaxCompetitorPerPool)
		})
	}
}

func TestLifecycleEndpoints(t *testing.T) {
	t.Parallel()

	stored := seededPoolStage(poolstage.PoolStageStatusUpcoming, uuid.New())
	repo := NewFakePoolStageRepository(stored)
	repo.PoolCounts[stored.ID] = PoolCount{Total: 2}
	api := newTestAPI(t, repo, NewFakeEventLookup())
	base := "/api/v1/pool-stages/" + stored.ID.String()
	ctx := CallerAdmin.Context(t.Context())

	started := api.PostCtx(ctx, base+"/start")
	require.Equal(t, http.StatusOK, started.Code, "body: %s", started.Body)
	startedBody := decodeBody(t, started.Body.Bytes())
	assert.Equal(t, "active", startedBody["status"])
	assert.NotNil(t, startedBody["started_at"])

	ended := api.PostCtx(ctx, base+"/end")
	require.Equal(t, http.StatusOK, ended.Code, "body: %s", ended.Body)
	endedBody := decodeBody(t, ended.Body.Bytes())
	assert.Equal(t, "ended", endedBody["status"])
	assert.NotNil(t, endedBody["completed_at"])
}

func TestLifecycleEndpointsRefuseNonAdmins(t *testing.T) {
	t.Parallel()

	tests := []struct {
		action string
		status poolstage.PoolStageStatus
	}{
		{"start", poolstage.PoolStageStatusUpcoming},
		{"end", poolstage.PoolStageStatusActive},
	}

	for _, action := range tests {
		for _, tt := range forbiddenCallers {
			t.Run(action.action+" "+tt.name, func(t *testing.T) {
				t.Parallel()

				stored := seededPoolStage(action.status, uuid.New())
				repo := NewFakePoolStageRepository(stored)
				repo.PoolCounts[stored.ID] = PoolCount{Total: 2}

				resp := newTestAPI(t, repo, NewFakeEventLookup()).PostCtx(
					tt.caller.Context(t.Context()), "/api/v1/pool-stages/"+stored.ID.String()+"/"+action.action)

				assert.Equal(t, http.StatusForbidden, resp.Code, "body: %s", resp.Body)
				assert.Equal(t, action.status, repo.PoolStages[stored.ID].Status)
			})
		}
	}
}

func TestDeleteEndpoint(t *testing.T) {
	t.Parallel()

	stored := seededPoolStage(poolstage.PoolStageStatusUpcoming, uuid.New())
	api := newTestAPI(t, NewFakePoolStageRepository(stored), NewFakeEventLookup())
	base := "/api/v1/pool-stages/" + stored.ID.String()

	ctx := CallerAdmin.Context(t.Context())

	deleted := api.DeleteCtx(ctx, base)
	require.Equal(t, http.StatusNoContent, deleted.Code, "body: %s", deleted.Body)
	assert.Empty(t, deleted.Body.String())

	assert.Equal(t, http.StatusNotFound, api.Get(base).Code)
	assert.Equal(t, http.StatusNotFound, api.DeleteCtx(ctx, base).Code)
}

func TestDeleteEndpointRefusesNonAdmins(t *testing.T) {
	t.Parallel()

	stored := seededPoolStage(poolstage.PoolStageStatusUpcoming, uuid.New())

	for _, tt := range forbiddenCallers {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakePoolStageRepository(stored)
			resp := newTestAPI(t, repo, NewFakeEventLookup()).
				DeleteCtx(tt.caller.Context(t.Context()), "/api/v1/pool-stages/"+stored.ID.String())

			assert.Equal(t, http.StatusForbidden, resp.Code, "body: %s", resp.Body)
			assert.Contains(t, repo.PoolStages, stored.ID)
		})
	}
}

func TestProposePoolsEndpoint(t *testing.T) {
	t.Parallel()

	f := newProposalFixture(5, 6, nil)
	path := "/api/v1/pool-stages/" + f.stage.ID.String() + "/proposed-pools"
	api := func(t *testing.T) humatest.TestAPI { return newTestAPI(t, f.repo, NewFakeEventLookup(f.event)) }

	t.Run("returns the proposal with snake_case keys", func(t *testing.T) {
		t.Parallel()

		resp := api(t).Post(path, map[string]any{"competitor_ids": competitorIDs(1, 5)})
		require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)

		pools := decodeBody(t, resp.Body.Bytes())["pools"].([]any)
		require.Len(t, pools, 1)
		first := pools[0].(map[string]any)
		assert.InDelta(t, 1, first["number"], 0)
		fencers := first["fencers"].([]any)
		require.Len(t, fencers, 5)
		for _, key := range []string{"competitor_id", "first_name", "last_name", "rating", "team"} {
			assert.Contains(t, fencers[0], key)
		}
	})

	t.Run("proposes the event's checked-in fencers when none are listed", func(t *testing.T) {
		t.Parallel()

		resp := api(t).Post(path, map[string]any{})
		require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)

		pools := decodeBody(t, resp.Body.Bytes())["pools"].([]any)
		require.Len(t, pools, 1)
		assert.Len(t, pools[0].(map[string]any)["fencers"], 5)
	})

	for name, ids := range map[string]any{
		"rejects fewer than four competitors before the handler runs": competitorIDs(1, 3),
		"rejects a malformed competitor before the handler runs":      append([]string{"nope"}, competitorIDs(1, 3)...),
	} {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			resp := api(t).Post(path, map[string]any{"competitor_ids": ids})
			assert.Equal(t, http.StatusUnprocessableEntity, resp.Code, "body: %s", resp.Body)
		})
	}
}
