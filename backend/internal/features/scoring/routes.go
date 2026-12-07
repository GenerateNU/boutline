package scoring

import (
	"math/rand/v2"
	"net/http"

	"boutline/internal/cache"
	"boutline/internal/features/bout"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/types"

	"github.com/danielgtaylor/huma/v2"
)

const (
	scoringBasePath    = "/api/v1/scoring"
	scoringByMatchPath = scoringBasePath + "/match/{bout_id}"
)

func RegisterScoringRoutes(api huma.API, params *types.ServiceParams) {
	repo := NewScoringRepository(params.DB)
	// nil in the shared test app, which builds routes without a real Redis connection.
	if params.Redis != nil {
		repo = NewCachedScoringRepository(repo, cache.NewRedisCache(params.Redis))
	}

	bouts := bout.NewBoutRepository(params.DB)
	memberships := tournamentuser.NewTournamentUserRepository(params.DB)

	RegisterScoringService(api, NewScoringService(repo, bouts, memberships))

	newRNG := func() *rand.Rand { return rand.New(rand.NewPCG(rand.Uint64(), rand.Uint64())) }
	RegisterOvertimeService(api, NewOvertimeService(NewOvertimeRepository(params.DB), bouts, memberships, newRNG))
}

func RegisterScoringService(api huma.API, service ScoringService) {
	huma.Register(api, huma.Operation{
		OperationID:   "createScoring",
		Method:        http.MethodPost,
		Path:          scoringBasePath,
		Summary:       "Create a scoring",
		Description:   "Create a new scoring entry. Only while the bout is active.",
		Tags:          []string{"Scoring"},
		DefaultStatus: http.StatusCreated,
	}, service.CreateScoring)

	huma.Register(api, huma.Operation{
		OperationID:   "createDoubleTouch",
		Method:        http.MethodPost,
		Path:          scoringBasePath + "/double-touch",
		Summary:       "Record an épée double touch",
		Description:   "One point to each fencer, stored as two rows sharing a pair_id; revoking either revokes both. Épée only, and refused when both fencers are one touch from points_to_win, since both can't win, and in overtime.",
		Tags:          []string{"Scoring"},
		DefaultStatus: http.StatusCreated,
	}, service.CreateDoubleTouch)

	huma.Register(api, huma.Operation{
		OperationID: "getScoringByID",
		Method:      http.MethodGet,
		Path:        scoringBasePath + "/{id}",
		Summary:     "Get a scoring by ID",
		Tags:        []string{"Scoring"},
	}, service.GetScoringByID)

	huma.Register(api, huma.Operation{
		OperationID: "revokeScoring",
		Method:      http.MethodPost,
		Path:        scoringBasePath + "/{id}/revoke",
		Summary:     "Revoke a scoring",
		Description: "Only while the bout is active. A touch from before overtime can't be revoked.",
		Tags:        []string{"Scoring"},
	}, service.RevokeScoring)

	huma.Register(api, huma.Operation{
		OperationID: "listScoring",
		Method:      http.MethodGet,
		Path:        scoringByMatchPath,

		Summary:     "List scoring for a match",
		Description: "Returns a match's scores in the order they were recorded. Revoked scores are excluded unless include_revoked is true.",
		Tags:        []string{"Scoring"},
	}, service.ListScoring)

	huma.Register(api, huma.Operation{
		OperationID: "updateScoringByID",
		Method:      http.MethodPatch,
		Path:        scoringBasePath + "/{id}",
		Summary:     "Update a scoring",
		Description: "A scoring that has been revoked cannot be edited. Only while the bout is active. A touch from before overtime can't be edited.",
		Tags:        []string{"Scoring"},
	}, service.UpdateScoringByID)

	huma.Register(api, huma.Operation{
		OperationID: "getScoringHistory",
		Method:      http.MethodGet,
		Path:        scoringByMatchPath + "/history",
		Summary:     "List a match's score history",
		Description: "Returns all of a match's scores newest first by created_at, ties broken by id, undone ones included and marked with revoked_at, each with both competitors' running scores. Once overtime has started, one overtime entry marks its start in time order, with the fencer given priority as competitor_id. Not paginated: a bout's scores are bounded by its points_to_win.",
		Tags:        []string{"Scoring"},
	}, service.GetScoringHistory)

	huma.Register(api, huma.Operation{
		OperationID:   "recordBoutResult",
		Method:        http.MethodPost,
		Path:          "/api/v1/bouts/{id}/result",
		Summary:       "Record a bout's final score",
		Description:   "For a bout fenced off the app. Ends an upcoming or active bout that has no live scores and stores each side's final score as one scoring. Only the bout's assigned referee. Scores run from 0 to points_to_win and can't tie.",
		Tags:          []string{"Scoring"},
		DefaultStatus: http.StatusCreated,
	}, service.RecordBoutResult)
}

func RegisterOvertimeService(api huma.API, service OvertimeService) {
	huma.Register(api, huma.Operation{
		OperationID: "startOvertime",
		Method:      http.MethodPost,
		Path:        "/api/v1/bouts/{id}/overtime",
		Summary:     "Start a bout's overtime",
		Description: "Only the bout's assigned referee, only for a tied score while the bout is active. A timed bout needs its clock run out first; an untimed one can start at any tied moment. " +
			"Draws at random which fencer has priority; repeating returns the same advantage. Resets the clock to the one-minute overtime. Can't be undone.",
		Tags: []string{"Bouts"},
	}, service.StartOvertime)
}
