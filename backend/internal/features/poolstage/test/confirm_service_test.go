package test

import (
	"context"
	"net/http"
	"testing"

	"boutline/internal/features/poolstage"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestConfirmPoolStage(t *testing.T) {
	t.Parallel()

	ready := poolstage.PoolStageBoutSummary{Pools: 2}
	unknownID := uuid.NewString()
	adminOnly := "this requires the admin role in the tournament"

	tests := []struct {
		name       string
		caller     Caller
		status     poolstage.PoolStageStatus
		summary    poolstage.PoolStageBoutSummary
		id         string
		wantCode   int
		wantDetail string
	}{
		{
			name: "bad id", status: poolstage.PoolStageStatusActive, summary: ready,
			id: "not-a-uuid", wantCode: http.StatusBadRequest,
		},
		{
			name: "unknown stage", status: poolstage.PoolStageStatusActive, summary: ready,
			id: unknownID, wantCode: http.StatusNotFound,
		},
		{
			name: "unknown stage as referee is 404 before 403", caller: CallerReferee,
			status: poolstage.PoolStageStatusActive, summary: ready,
			id: unknownID, wantCode: http.StatusNotFound,
		},
		{
			name: "referee", caller: CallerReferee, status: poolstage.PoolStageStatusActive, summary: ready,
			wantCode: http.StatusForbidden, wantDetail: adminOnly,
		},
		{
			name: "referee on an ended stage", caller: CallerReferee, status: poolstage.PoolStageStatusEnded,
			wantCode: http.StatusForbidden, wantDetail: adminOnly,
		},
		{
			name: "non-member", caller: CallerNonMember, status: poolstage.PoolStageStatusActive, summary: ready,
			wantCode: http.StatusForbidden, wantDetail: adminOnly,
		},
		{
			name: "no pools", status: poolstage.PoolStageStatusActive,
			wantCode:   http.StatusConflict,
			wantDetail: "a pool stage needs at least one pool before its results can be confirmed",
		},
		{
			name: "pool without bouts", status: poolstage.PoolStageStatusActive,
			summary:    poolstage.PoolStageBoutSummary{Pools: 2, EmptyPools: 1},
			wantCode:   http.StatusConflict,
			wantDetail: "every pool needs at least one bout before its results can be confirmed",
		},
		{
			name: "empty pool wins over open bout", status: poolstage.PoolStageStatusActive,
			summary:    poolstage.PoolStageBoutSummary{Pools: 2, EmptyPools: 1, OpenBouts: 1},
			wantCode:   http.StatusConflict,
			wantDetail: "every pool needs at least one bout before its results can be confirmed",
		},
		{
			name: "open bout", status: poolstage.PoolStageStatusActive,
			summary:    poolstage.PoolStageBoutSummary{Pools: 2, OpenBouts: 1},
			wantCode:   http.StatusConflict,
			wantDetail: "every bout must end before the pool results can be confirmed",
		},
		{
			name: "ends an active stage", status: poolstage.PoolStageStatusActive, summary: ready,
			wantCode: http.StatusOK,
		},
		{
			name: "ends an upcoming stage", status: poolstage.PoolStageStatusUpcoming, summary: ready,
			wantCode: http.StatusOK,
		},
		{
			name: "already ended is returned as stored", status: poolstage.PoolStageStatusEnded,
			wantCode: http.StatusOK,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stage := seededPoolStage(tt.status, uuid.New())
			repo := NewFakeConfirmRepository(stage)
			repo.Summaries[stage.ID] = tt.summary
			service := poolstage.NewConfirmService(repo, NewTestMemberships())

			id := tt.id
			if id == "" {
				id = stage.ID.String()
			}

			out, err := service.ConfirmPoolStage(
				tt.caller.Context(context.Background()), &poolstage.PoolStageIDInput{ID: id})

			if tt.wantCode != http.StatusOK {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				if tt.wantDetail != "" {
					assert.Equal(t, tt.wantDetail, detail)
				}
				assert.Equal(t, stage, repo.PoolStages[stage.ID])

				return
			}

			require.NoError(t, err)
			assert.Equal(t, poolstage.PoolStageStatusEnded, out.Body.Status)
			assert.Equal(t, stage.ID.String(), out.Body.ID)
			assert.Equal(t, poolstage.PoolStageStatusEnded, repo.PoolStages[stage.ID].Status)
		})
	}
}
