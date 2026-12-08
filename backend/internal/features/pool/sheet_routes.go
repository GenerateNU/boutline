package pool

import (
	"net/http"

	"boutline/internal/cache"
	"boutline/internal/types"

	"github.com/danielgtaylor/huma/v2"
)

const poolSheetBasePath = "/api/v1/pool-sheets"

func RegisterPoolSheetRoutes(api huma.API, params *types.ServiceParams) {
	repo := NewPoolSheetRepository(params.DB)
	sheets := NewPoolSheetLoader(repo)
	// nil in the shared test app, which builds routes without a real Redis connection.
	if params.Redis != nil {
		sheets = NewCachedPoolSheetLoader(sheets, cache.NewRedisCache(params.Redis))
	}

	RegisterPoolSheetService(api, NewPoolSheetService(repo, sheets))
}

func RegisterPoolSheetService(api huma.API, service PoolSheetService) {
	huma.Register(api, huma.Operation{
		OperationID: "listPoolSheets",
		Method:      http.MethodGet,
		Path:        poolSheetBasePath,
		Summary:     "List pool sheets",
		Tags:        []string{"Pool Sheets"},
	}, service.ListPoolSheets)

	huma.Register(api, huma.Operation{
		OperationID: "getPoolSheetByID",
		Method:      http.MethodGet,
		Path:        poolSheetBasePath + "/{id}",
		Summary:     "Get a pool sheet by pool ID",
		Tags:        []string{"Pool Sheets"},
	}, service.GetPoolSheetByID)
}
