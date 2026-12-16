package middlewares

import (
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
)

// NewUnlockedCodesMiddleware puts the join codes in the viewer's unlock cookies on
// the request context for handlers to read with session.UnlockedCodesFrom.
func NewUnlockedCodesMiddleware() func(huma.Context, func(huma.Context)) {
	return func(ctx huma.Context, next func(huma.Context)) {
		codes := session.ParseUnlockedCodes(huma.ReadCookies(ctx))
		if codes == nil {
			next(ctx)
			return
		}

		next(huma.WithContext(ctx, session.WithUnlockedCodes(ctx.Context(), codes)))
	}
}
