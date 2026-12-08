package seed

import (
	"net/http"

	"boutline/internal/types"

	"github.com/danielgtaylor/huma/v2"
)

func RegisterSeedRoutes(api huma.API, params *types.ServiceParams) {
	handler := NewSeedHandler(params.DB)
	huma.Register(api, huma.Operation{
		OperationID: "seed-database",
		Method:      http.MethodGet,
		Path:        "/api/v1/seed",
		Summary:     "Load the sample data, showing progress as it goes",
		Tags:        []string{"System"},
	}, handler.Run)
}
