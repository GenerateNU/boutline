package bout

import (
	"net/http"

	"boutline/internal/features/boutcache"
	"boutline/internal/features/pool"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/types"

	"github.com/danielgtaylor/huma/v2"
)

const boutBasePath = "/api/v1/bouts"

func RegisterBoutRoutes(api huma.API, params *types.ServiceParams) {
	repo := NewBoutRepository(params.DB)
	// nil in the shared test app, which builds routes without a real Redis connection.
	if params.Redis != nil {
		repo = NewCachedBoutRepository(repo, boutcache.NewRedisInvalidator(params.DB, params.Redis))
	}

	RegisterBoutService(api, NewBoutService(
		repo,
		tournament.NewTournamentRepository(params.DB),
		pool.NewPoolRepository(params.DB),
		tournamentuser.NewTournamentUserRepository(params.DB),
	))
}

func RegisterBoutService(api huma.API, service BoutService) {
	huma.Register(api, huma.Operation{
		OperationID:   "createBout",
		Method:        http.MethodPost,
		Path:          boutBasePath,
		Summary:       "Create a bout",
		Tags:          []string{"Bouts"},
		DefaultStatus: http.StatusCreated,
	}, service.CreateBout)

	huma.Register(api, huma.Operation{
		OperationID: "listBouts",
		Method:      http.MethodGet,
		Path:        boutBasePath,
		Summary:     "List bouts",
		Tags:        []string{"Bouts"},
	}, service.ListBouts)

	// Unpaginated: one fencer's pool and tableau bouts are a small, bounded set.
	huma.Register(api, huma.Operation{
		OperationID: "listCompetitorBouts",
		Method:      http.MethodGet,
		Path:        "/api/v1/competitors/{id}/bouts",
		Summary:     "List a competitor's pool and tableau bouts",
		Description: "Each bout is seen from the competitor's side. Scores are null until a bout starts.",
		Tags:        []string{"Bouts"},
	}, service.ListCompetitorBouts)

	huma.Register(api, huma.Operation{
		OperationID: "getBoutByID",
		Method:      http.MethodGet,
		Path:        boutBasePath + "/{id}",
		Summary:     "Get a bout by ID",
		Tags:        []string{"Bouts"},
	}, service.GetBoutByID)

	huma.Register(api, huma.Operation{
		OperationID: "updateBoutByID",
		Method:      http.MethodPatch,
		Path:        boutBasePath + "/{id}",
		Summary:     "Update a bout",
		Description: "Only upcoming bouts can be edited.",
		Tags:        []string{"Bouts"},
	}, service.UpdateBoutByID)

	huma.Register(api, huma.Operation{
		OperationID: "claimBout",
		Method:      http.MethodPost,
		Path:        boutBasePath + "/{id}/claim",
		Summary:     "Claim a bout as its referee",
		Description: "Sets referee_id to the caller. The caller needs the referee role in the bout's tournament; the bout must be upcoming and unassigned or already the caller's.",
		Tags:        []string{"Bouts"},
	}, service.ClaimBout)

	huma.Register(api, huma.Operation{
		OperationID: "startBout",
		Method:      http.MethodPost,
		Path:        boutBasePath + "/{id}/start",
		Summary:     "Start a bout",
		Description: "Moves an upcoming bout to active and records started_at. The tournament must be active and the bout must have a referee. For a pool bout it also starts its pool and moves its pool stage to active if they haven't started.",
		Tags:        []string{"Bouts"},
	}, service.StartBout)

	huma.Register(api, huma.Operation{
		OperationID: "endBout",
		Method:      http.MethodPost,
		Path:        boutBasePath + "/{id}/end",
		Summary:     "End a bout",
		Description: "Moves an active bout to end and records completed_at. For a pool bout it also completes its pool once every bout of the pool has ended.",
		Tags:        []string{"Bouts"},
	}, service.EndBout)

	huma.Register(api, huma.Operation{
		OperationID:   "moveReferee",
		Method:        http.MethodPut,
		Path:          "/api/v1/tournaments/{tournament_id}/users/{user_id}/assignment",
		Summary:       "Assign a referee, first clearing what they held",
		Tags:          []string{"Bouts"},
		DefaultStatus: http.StatusNoContent,
	}, service.MoveReferee)

	huma.Register(api, huma.Operation{
		OperationID: "setRefereeMode",
		Method:      http.MethodPut,
		Path:        boutBasePath + "/{id}/referee-mode",
		Summary:     "Choose how a bout is refereed",
		Description: "Records the referee's one-time choice: timed (the clock runs on the referee screen), untimed (time is kept elsewhere) or result (the final score is entered). Only the assigned referee, before the bout ends. Repeating the same choice succeeds; a different one once chosen is a 409.",
		Tags:        []string{"Bouts"},
	}, service.SetRefereeMode)

	huma.Register(api, huma.Operation{
		OperationID: "saveBoutClock",
		Method:      http.MethodPut,
		Path:        boutBasePath + "/{id}/clock",
		Summary:     "Save a bout's clock",
		Description: "Records how much of the time limit the referee's clock has run (the limit is 60 s once overtime has started), which may be less than before when the referee winds it back. Only the assigned referee, only while the bout is active. The latest recorded_at wins: a save recorded before the stored one is ignored and returns the bout unchanged.",
		Tags:        []string{"Bouts"},
	}, service.SaveBoutClock)

	huma.Register(api, huma.Operation{
		OperationID:   "deleteBoutByID",
		Method:        http.MethodDelete,
		Path:          boutBasePath + "/{id}",
		Summary:       "Delete a bout",
		Description:   "Only upcoming or ended bouts can be deleted; an active bout must be ended first.",
		Tags:          []string{"Bouts"},
		DefaultStatus: http.StatusNoContent,
	}, service.DeleteBoutByID)
}
