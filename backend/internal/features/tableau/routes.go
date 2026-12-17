package tableau

import (
	"net/http"

	"boutline/internal/cache"
	"boutline/internal/features/event"
	"boutline/internal/types"

	"github.com/danielgtaylor/huma/v2"
)

const (
	tableauPath     = "/api/v1/events/{id}/tableau"
	tableauListPath = "/api/v1/tableaus"
)

func RegisterTableauRoutes(api huma.API, params *types.ServiceParams) {
	repo := NewTableauRepository(params.DB)
	tableaus := NewTableauLoader(repo)
	// nil in the shared test app, which builds routes without a real Redis connection.
	if params.Redis != nil {
		tableaus = NewCachedTableauLoader(tableaus, cache.NewRedisCache(params.Redis))
	}

	RegisterTableauService(api, NewTableauService(repo, event.NewEventRepository(params.DB), tableaus))
}

func RegisterTableauService(api huma.API, service TableauService) {
	// Deliberately unpaginated: a tableau is a bounded aggregate, not a list.
	huma.Register(api, huma.Operation{
		OperationID: "getTableauByEventID",
		Method:      http.MethodGet,
		Path:        tableauPath,
		Summary:     "Get an event's direct elimination tableau",
		Description: "Empty rounds until a tableau is drawn. Scores are null until a bout starts.",
		Tags:        []string{"Events"},
	}, service.GetTableau)

	huma.Register(api, huma.Operation{
		OperationID: "listTableaus",
		Method:      http.MethodGet,
		Path:        tableauListPath,
		Summary:     "Get the tableaus of several events",
		Description: "One entry per visible event, shaped like the single-event tableau plus event_id. Bounded by the id limit, not paginated.",
		Tags:        []string{"Events"},
	}, service.ListTableaus)
}
