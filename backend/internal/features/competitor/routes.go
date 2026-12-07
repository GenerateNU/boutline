package competitor

import (
	"net/http"

	"boutline/internal/features/athlete"
	"boutline/internal/features/event"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/types"

	"github.com/danielgtaylor/huma/v2"
)

const (
	competitorBasePath  = "/api/v1/competitors"
	tournamentTeamsPath = "/api/v1/tournaments/{id}/teams"
	clubsPath           = "/api/v1/clubs"
)

func RegisterCompetitorRoutes(api huma.API, params *types.ServiceParams) {
	// One repository serves as both the membership (role) and visibility lookups.
	tournamentUsers := tournamentuser.NewTournamentUserRepository(params.DB)

	RegisterCompetitorService(api, NewCompetitorService(
		NewCompetitorRepository(params.DB),
		event.NewEventRepository(params.DB),
		tournament.NewTournamentRepository(params.DB),
		tournamentUsers,
		tournamentUsers,
		athlete.NewAthleteRepository(params.DB),
	))
}

func RegisterCompetitorService(api huma.API, service CompetitorService) {
	huma.Register(api, huma.Operation{
		OperationID:   "createCompetitor",
		Method:        http.MethodPost,
		Path:          competitorBasePath,
		Summary:       "Create a competitor",
		Tags:          []string{"Competitors"},
		DefaultStatus: http.StatusCreated,
	}, service.CreateCompetitor)

	huma.Register(api, huma.Operation{
		OperationID: "checkInCompetitors",
		Method:      http.MethodPost,
		Path:        competitorBasePath + "/batch-check-in",
		Summary:     "Check in or un-check-in many competitors",
		Description: "Only the tournament's admins can do this. Competitors that are not in tournamentId are " +
			"reported as failed. Whatever can be applied is applied: the response is 200 with each failed " +
			"competitor and its reason, even when all of them fail.",
		Tags: []string{"Competitors"},
	}, service.CheckInCompetitors)

	huma.Register(api, huma.Operation{
		OperationID: "deleteCompetitors",
		Method:      http.MethodPost,
		Path:        competitorBasePath + "/batch-delete",
		Summary:     "Delete many competitors",
		Description: "Only the tournament's admins can do this. Competitors that are not in tournamentId, or " +
			"who have fenced a bout, are reported as failed. Whatever can be applied is applied: the response " +
			"is 200 with each failed competitor and its reason, even when all of them fail.",
		Tags: []string{"Competitors"},
	}, service.DeleteCompetitors)

	huma.Register(api, huma.Operation{
		OperationID: "createCompetitors",
		Method:      http.MethodPost,
		Path:        competitorBasePath + "/batch-create",
		Summary:     "Create many competitors",
		Description: "Only the tournament's admins can do this. Events must belong to tournamentId. Whatever " +
			"can be applied is applied: the response is 200 with the created competitors in request order and " +
			"each failed item's index and reason, even when all of them fail.",
		Tags: []string{"Competitors"},
		// 5000 create items outgrow Huma's 1 MiB default; stays under Fiber's 4 MB body limit.
		MaxBodyBytes: 3 << 20,
	}, service.CreateCompetitors)

	huma.Register(api, huma.Operation{
		OperationID: "listCompetitors",
		Method:      http.MethodGet,
		Path:        competitorBasePath,
		Summary:     "List competitors, optionally fuzzy-matched by name",
		Tags:        []string{"Competitors"},
	}, service.ListCompetitors)

	huma.Register(api, huma.Operation{
		OperationID: "listTournamentTeams",
		Method:      http.MethodGet,
		Path:        tournamentTeamsPath,
		Summary:     "List the clubs competing in a tournament, optionally fuzzy-matched by name",
		Description: "Clubs are the distinct teams of the tournament's competitors, each with its competitor count; " +
			"unaffiliated competitors are left out.",
		Tags: []string{"Tournaments"},
	}, service.ListTeamsByTournament)

	huma.Register(api, huma.Operation{
		OperationID: "listClubs",
		Method:      http.MethodGet,
		Path:        clubsPath,
		Summary:     "List every club, optionally fuzzy-matched by name",
		Description: "Clubs are the distinct primary and secondary clubs of all competitors, each with its " +
			"competitor count.",
		Tags: []string{"Competitors"},
	}, service.ListClubs)

	huma.Register(api, huma.Operation{
		OperationID: "getCompetitorByID",
		Method:      http.MethodGet,
		Path:        competitorBasePath + "/{id}",
		Summary:     "Get a competitor by ID",
		Tags:        []string{"Competitors"},
	}, service.GetCompetitorByID)

	huma.Register(api, huma.Operation{
		OperationID: "updateCompetitorByID",
		Method:      http.MethodPatch,
		Path:        competitorBasePath + "/{id}",
		Summary:     "Update a competitor",
		Description: "Fields left out of the body are left as they are",
		Tags:        []string{"Competitors"},
	}, service.UpdateCompetitorByID)

	huma.Register(api, huma.Operation{
		OperationID: "deleteCompetitor",
		Method:      http.MethodDelete,
		Path:        competitorBasePath + "/{id}",
		Summary:     "Delete a competitor",
		Description: "Only the tournament's admins can delete a competitor. " +
			"A competitor who has fenced a bout cannot be deleted.",
		Tags:          []string{"Competitors"},
		DefaultStatus: http.StatusNoContent,
	}, service.DeleteCompetitor)
}
