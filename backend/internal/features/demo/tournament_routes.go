package demo

import (
	"net/http"

	"github.com/danielgtaylor/huma/v2"
)

const demoTournamentsPath = "/api/v1/demo/tournaments"

func RegisterDemoTournamentService(api huma.API, service DemoTournamentService) {
	huma.Register(api, huma.Operation{
		OperationID: "listDemoTournaments",
		Method:      http.MethodGet,
		Path:        demoTournamentsPath,
		Summary:     "List the demo tournaments the caller is staff on",
		Description: "Newest demo first. Any role on the tournament counts.",
		Tags:        []string{"Demo"},
	}, service.ListDemoTournaments)

	huma.Register(api, huma.Operation{
		OperationID: "getDemoTournament",
		Method:      http.MethodGet,
		Path:        demoTournamentsPath + "/{id}",
		Summary:     "Get a demo tournament's story stage",
		Description: "Names how far the demo has got and where to carry on. " +
			"A tournament that is not a demo, or that the caller is not staff on, is not found.",
		Tags: []string{"Demo"},
	}, service.GetDemoTournament)

	huma.Register(api, huma.Operation{
		OperationID: "resetDemoTournament",
		Method:      http.MethodPut,
		Path:        demoTournamentsPath + "/{id}/scenario",
		Summary:     "Reset a demo tournament to a scenario",
		Description: "Replaces the demo event's fencers, pools, tableau, bouts and scores with the scenario's, " +
			"keeping the tournament, its join code and its staff. Only the tournament's admins may reset it.",
		Tags: []string{"Demo"},
	}, service.ResetDemoTournament)
}
