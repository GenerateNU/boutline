package demo

import (
	"net/http"
	"time"

	"boutline/internal/types"

	"github.com/danielgtaylor/huma/v2"
)

// RoutesEnabled mounts the demo endpoint. Flip it off to ship without demo tools.
const RoutesEnabled = true

func RegisterDemoRoutes(api huma.API, params *types.ServiceParams) {
	RegisterDemoService(api, NewDemoService(NewDemoRepository(params.DB), time.Now))
	RegisterDemoTournamentService(api, NewDemoTournamentService(NewDemoTournamentRepository(params.DB), time.Now))
}

func RegisterDemoService(api huma.API, service DemoService) {
	huma.Register(api, huma.Operation{
		OperationID: "createDemoScenario",
		Method:      http.MethodPost,
		Path:        "/api/v1/demo/scenarios",
		Summary:     "Create a demo tournament frozen at a chosen moment",
		Description: "Any signed-in user may call it. Writes a fresh private tournament, with the caller as its admin " +
			"and the account at referee_email as its referee, and returns where to pick it up. " +
			"Bouts still to fence have no referee, so whoever starts one claims it.",
		Tags:          []string{"Demo"},
		DefaultStatus: http.StatusCreated,
	}, service.CreateScenario)
}
