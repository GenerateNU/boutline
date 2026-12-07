package routers

import (
	"boutline/internal/features/athlete"
	"boutline/internal/features/bout"
	"boutline/internal/features/competitor"
	"boutline/internal/features/demo"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/event"
	"boutline/internal/features/eventresult"
	"boutline/internal/features/geocode"
	"boutline/internal/features/health"
	"boutline/internal/features/pool"
	"boutline/internal/features/poolstage"
	"boutline/internal/features/scoring"
	"boutline/internal/features/seed"
	"boutline/internal/features/tableau"
	"boutline/internal/features/tournament"
	"boutline/internal/features/user"
	"boutline/internal/types"

	"github.com/gofiber/fiber/v2"
)

// SetUpRoutes mounts every feature. A feature owns its own routes file under
// internal/features/<name> and is registered with one call from here.
func SetUpRoutes(app *fiber.App, routeParams types.RouteParams) {
	health.RegisterHealthRoutes(routeParams.API, routeParams.ServiceParams)
	seed.RegisterSeedRoutes(routeParams.API, routeParams.ServiceParams)
	tournament.RegisterTournamentRoutes(routeParams.API, routeParams.ServiceParams)
	scoring.RegisterScoringRoutes(routeParams.API, routeParams.ServiceParams)
	bout.RegisterBoutRoutes(routeParams.API, routeParams.ServiceParams)
	directelimination.RegisterDirectEliminationRoutes(routeParams.API, routeParams.ServiceParams)
	directelimination.RegisterDirectEliminationDrawRoutes(routeParams.API, routeParams.ServiceParams)
	event.RegisterEventRoutes(routeParams.API, routeParams.ServiceParams)
	tableau.RegisterTableauRoutes(routeParams.API, routeParams.ServiceParams)
	eventresult.RegisterEventResultRoutes(routeParams.API, routeParams.ServiceParams)
	eventresult.RegisterPoolStageResultRoutes(routeParams.API, routeParams.ServiceParams)
	user.RegisterUserRoutes(routeParams.API, routeParams.ServiceParams)
	geocode.RegisterLocationRoutes(routeParams.API, routeParams.ServiceParams)
	competitor.RegisterCompetitorRoutes(routeParams.API, routeParams.ServiceParams)
	athlete.RegisterAthleteRoutes(routeParams.API, routeParams.ServiceParams)
	poolstage.RegisterPoolStageRoutes(routeParams.API, routeParams.ServiceParams)
	poolstage.RegisterPoolStageConfirmRoutes(routeParams.API, routeParams.ServiceParams)
	pool.RegisterPoolRoutes(routeParams.API, routeParams.ServiceParams)
	pool.RegisterPoolSheetRoutes(routeParams.API, routeParams.ServiceParams)
	if demo.RoutesEnabled {
		demo.RegisterDemoRoutes(routeParams.API, routeParams.ServiceParams)
	}

	// Fiber owns anything Huma did not claim, so the catch-all stays here.
	setUpNotFoundHandler(app)
}

func setUpNotFoundHandler(app *fiber.App) {
	app.Use(func(c *fiber.Ctx) error {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "Route not found",
			"path":  c.Path(),
		})
	})
}
