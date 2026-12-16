package middlewares

import (
	"context"
	"net/http"

	"github.com/danielgtaylor/huma/v2"
	"github.com/danielgtaylor/huma/v2/adapters/humafiber"
)

// NewSetCookieMiddleware lets an operation send several cookies. The Fiber adapter
// appends headers with Fiber's Ctx.Append, which folds repeats into one
// comma-joined value; that is invalid for Set-Cookie and drops every cookie after
// the first.
func NewSetCookieMiddleware() func(huma.Context, func(huma.Context)) {
	return func(ctx huma.Context, next func(huma.Context)) {
		next(setCookieContext{ctx})
	}
}

// Embedding through an alias, because a field named Context would hide
// huma.Context's Context method.
type humaContext = huma.Context

type setCookieContext struct {
	humaContext
}

func (c setCookieContext) AppendHeader(name, value string) {
	if http.CanonicalHeaderKey(name) != "Set-Cookie" {
		c.humaContext.AppendHeader(name, value)
		return
	}
	humafiber.UnwrapV2(c.humaContext).Response().Header.Add(name, value)
}

// Unwrap keeps humafiber.UnwrapV2 working through this wrapper, and WithContext
// keeps later middleware from replacing it.
func (c setCookieContext) Unwrap() huma.Context {
	return c.humaContext
}

func (c setCookieContext) WithContext(ctx context.Context) huma.Context {
	return setCookieContext{huma.WithContext(c.humaContext, ctx)}
}
