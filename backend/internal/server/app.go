package server

import (
	"fmt"

	"boutline/internal/config"
	"boutline/internal/errs"
	"boutline/internal/features/user"
	"boutline/internal/server/middlewares"
	"boutline/internal/server/routers"
	"boutline/internal/types"
	"boutline/internal/utils"

	"github.com/danielgtaylor/huma/v2"
	"github.com/danielgtaylor/huma/v2/adapters/humafiber"
	"github.com/gofiber/fiber/v2"
	"github.com/redis/go-redis/v9"
	"gorm.io/gorm"
)

func CreateApp(cfg *config.Configuration, db *gorm.DB, redisClient *redis.Client) *fiber.App {
	app := fiber.New(fiber.Config{
		ServerHeader: cfg.App.Name,
		AppName:      fmt.Sprintf("%s API %s", cfg.App.Name, cfg.App.Version),
		ErrorHandler: errs.ErrorHandler,
	})

	middlewares.SetUpMiddlewares(app, cfg)

	// Feature routes go through Huma, which generates the OpenAPI spec at
	// /openapi.json and the docs UI at /docs from the operations they register.
	humaConfig := huma.DefaultConfig(cfg.App.Name, cfg.App.Version)
	humaConfig.DocsRenderer = huma.DocsRendererSwaggerUI
	humaConfig.Components.SecuritySchemes = map[string]*huma.SecurityScheme{
		user.UserBearerScheme: {Type: "http", Scheme: "bearer", BearerFormat: "JWT"},
	}

	api := humafiber.NewV2(app, humaConfig)
	api.OpenAPI().OnAddOperation = append(api.OpenAPI().OnAddOperation, middlewares.ApplyDefaultSecurity)

	// Huma copies the middleware chain onto each operation as it registers, so
	// this must come before SetUpRoutes or no route would be protected.
	tokens := user.NewUserTokenManager(cfg.JWTSecret, user.UserTokenTTL)
	api.UseMiddleware(middlewares.NewClientIPMiddleware(cfg.RateLimit.ProxySecret))
	api.UseMiddleware(middlewares.NewSetCookieMiddleware())
	api.UseMiddleware(middlewares.NewAuthMiddleware(api, tokens, user.NewUserRepository(db)))
	api.UseMiddleware(middlewares.NewUnlockedCodesMiddleware())

	routers.SetUpRoutes(app, types.RouteParams{
		API:       api,
		Validator: utils.NewValidator(),
		ServiceParams: &types.ServiceParams{
			Config: cfg,
			DB:     db,
			Redis:  redisClient,
		},
	})

	return app
}
