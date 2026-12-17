package middlewares

import (
	"crypto/subtle"
	"net"

	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
)

// The Next.js server sets these on every request it makes for a visitor. They
// must match frontend/src/services/client-ip.ts.
const (
	ClientIPHeader    = "X-Boutline-Client-IP"
	ProxySecretHeader = "X-Boutline-Proxy-Secret"
)

// NewClientIPMiddleware puts the visitor's IP on the request context for
// handlers to read with session.ClientIPFrom. Browsers reach the backend
// through Next.js, so the connection's address is Next's; Next forwards the
// visitor's IP instead, and it is trusted only alongside the shared secret,
// since the API is public and anyone can send the header. Without the secret
// the connection's address is used, which callers can't forge.
func NewClientIPMiddleware(proxySecret string) func(huma.Context, func(huma.Context)) {
	return func(ctx huma.Context, next func(huma.Context)) {
		ip := remoteIP(ctx.RemoteAddr())
		if forwarded := ctx.Header(ClientIPHeader); fromTrustedProxy(ctx, proxySecret) && net.ParseIP(forwarded) != nil {
			ip = forwarded
		}

		next(huma.WithContext(ctx, session.WithClientIP(ctx.Context(), ip)))
	}
}

func fromTrustedProxy(ctx huma.Context, proxySecret string) bool {
	sent := ctx.Header(ProxySecretHeader)
	return proxySecret != "" && subtle.ConstantTimeCompare([]byte(sent), []byte(proxySecret)) == 1
}

func remoteIP(addr string) string {
	if host, _, err := net.SplitHostPort(addr); err == nil {
		return host
	}
	return addr
}
