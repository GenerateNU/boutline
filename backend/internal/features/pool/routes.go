package pool

import (
	"net/http"

	"boutline/internal/features/boutcache"
	"boutline/internal/features/poolstage"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/types"

	"github.com/danielgtaylor/huma/v2"
)

const poolBasePath = "/api/v1/pools"

func RegisterPoolRoutes(api huma.API, params *types.ServiceParams) {
	repo := NewPoolRepository(params.DB)
	// nil in the shared test app, which builds routes without a real Redis connection.
	if params.Redis != nil {
		repo = NewCachedPoolRepository(repo, boutcache.NewRedisInvalidator(params.DB, params.Redis))
	}

	RegisterPoolService(api, NewPoolService(
		repo,
		poolstage.NewPoolStageRepository(params.DB),
		tournamentuser.NewTournamentUserRepository(params.DB),
	))
}

func RegisterPoolService(api huma.API, service PoolService) {
	huma.Register(api, huma.Operation{
		OperationID: "createPools",
		Method:      http.MethodPost,
		Path:        poolBasePath,
		Summary:     "Create pools with their bouts",
		Description: "Creates every pool in one transaction, seats each pool's fencers in the order listed " +
			"and schedules its bouts in the standard pool order. " +
			"Every pool must belong to the same upcoming pool stage.",
		Tags:          []string{"Pools"},
		DefaultStatus: http.StatusCreated,
	}, service.CreatePools)

	huma.Register(api, huma.Operation{
		OperationID: "listPools",
		Method:      http.MethodGet,
		Path:        poolBasePath,
		Summary:     "List pools",
		Tags:        []string{"Pools"},
	}, service.ListPools)

	huma.Register(api, huma.Operation{
		OperationID: "getPoolByID",
		Method:      http.MethodGet,
		Path:        poolBasePath + "/{id}",
		Summary:     "Get a pool by ID",
		Tags:        []string{"Pools"},
	}, service.GetPoolByID)

	huma.Register(api, huma.Operation{
		OperationID: "updatePoolByID",
		Method:      http.MethodPatch,
		Path:        poolBasePath + "/{id}",
		Summary:     "Update a pool",
		Tags:        []string{"Pools"},
	}, service.UpdatePoolByID)

	huma.Register(api, huma.Operation{
		OperationID: "startPool",
		Method:      http.MethodPost,
		Path:        poolBasePath + "/{id}/start",
		Summary:     "Start a pool",
		Description: "Records started_at. The pool needs a referee and its pool stage must be active.",
		Tags:        []string{"Pools"},
	}, service.StartPool)

	huma.Register(api, huma.Operation{
		OperationID: "endPool",
		Method:      http.MethodPost,
		Path:        poolBasePath + "/{id}/end",
		Summary:     "End a pool",
		Description: "Records completed_at. Every bout in the pool must have ended.",
		Tags:        []string{"Pools"},
	}, service.EndPool)

	huma.Register(api, huma.Operation{
		OperationID:   "deletePoolByID",
		Method:        http.MethodDelete,
		Path:          poolBasePath + "/{id}",
		Summary:       "Delete a pool",
		Description:   "Deletes the pool with its bouts. A pool that has started cannot be deleted.",
		Tags:          []string{"Pools"},
		DefaultStatus: http.StatusNoContent,
	}, service.DeletePoolByID)
}
