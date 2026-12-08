package poolstage

import (
	"net/http"

	"boutline/internal/features/boutcache"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/types"

	"github.com/danielgtaylor/huma/v2"
)

func RegisterPoolStageConfirmRoutes(api huma.API, params *types.ServiceParams) {
	repo := NewConfirmRepository(params.DB)
	if params.Redis != nil {
		repo = NewCachedConfirmRepository(repo, boutcache.NewRedisInvalidator(params.DB, params.Redis))
	}

	RegisterConfirmService(api, NewConfirmService(repo, tournamentuser.NewTournamentUserRepository(params.DB)))
}

func RegisterConfirmService(api huma.API, service ConfirmService) {
	huma.Register(api, huma.Operation{
		OperationID: "confirmPoolStage",
		Method:      http.MethodPost,
		Path:        poolStageBasePath + "/{id}/confirm",
		Summary:     "Confirm a pool stage's results",
		Description: "Tournament admin only. Needs at least one pool, every pool to have bouts, and every bout to have ended. " +
			"Fills missing pool and stage start and end times from the bouts and ends the stage. " +
			"Confirming an already ended stage returns it unchanged.",
		Tags: []string{"Pool Stages"},
	}, service.ConfirmPoolStage)
}
