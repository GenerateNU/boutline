package middlewares

import (
	"net/http"

	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
)

// NewUnlockedCodesMiddleware puts the join codes in the viewer's unlock cookie on
// the request context for handlers to read with session.UnlockedCodesFrom.
func NewUnlockedCodesMiddleware() func(huma.Context, func(huma.Context)) {
	return func(ctx huma.Context, next func(huma.Context)) {
		// net/http's parser skips malformed cookies rather than failing the lot.
		request := &http.Request{Header: http.Header{"Cookie": {ctx.Header("Cookie")}}}
		cookie, err := request.Cookie(session.UnlockedCodesCookieName)
		if err != nil {
			next(ctx)
			return
		}

		next(huma.WithContext(ctx, session.WithUnlockedCodes(ctx.Context(), session.ParseUnlockedCodes(cookie.Value))))
	}
}
