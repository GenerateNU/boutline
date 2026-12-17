package middlewares_test

import (
	"context"
	"net/http"
	"testing"

	"boutline/internal/server/middlewares"
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const testProxySecret = "a-proxy-secret-that-is-at-least-32-bytes"

type ipOutput struct {
	Body struct {
		IP string `json:"ip"`
	}
}

func TestClientIPMiddleware(t *testing.T) {
	t.Parallel()

	// humatest requests arrive from this address.
	const remote = "127.0.0.1"

	tests := []struct {
		name       string
		configured string
		headers    []any
		wantIP     string
	}{
		{name: "uses the connection's address with no forwarded IP", configured: testProxySecret, wantIP: remote},
		{
			name:       "trusts the forwarded IP alongside the shared secret",
			configured: testProxySecret,
			headers:    []any{middlewares.ClientIPHeader + ": 203.0.113.7", middlewares.ProxySecretHeader + ": " + testProxySecret},
			wantIP:     "203.0.113.7",
		},
		{
			name:       "ignores a forwarded IP without the secret",
			configured: testProxySecret,
			headers:    []any{middlewares.ClientIPHeader + ": 203.0.113.7"},
			wantIP:     remote,
		},
		{
			name:       "ignores a forwarded IP with the wrong secret",
			configured: testProxySecret,
			headers:    []any{middlewares.ClientIPHeader + ": 203.0.113.7", middlewares.ProxySecretHeader + ": guess"},
			wantIP:     remote,
		},
		{
			name:    "ignores a forwarded IP when no secret is configured, even an empty one sent",
			headers: []any{middlewares.ClientIPHeader + ": 203.0.113.7", middlewares.ProxySecretHeader + ": "},
			wantIP:  remote,
		},
		{
			name:       "ignores a forwarded value that is not an IP",
			configured: testProxySecret,
			headers:    []any{middlewares.ClientIPHeader + ": not-an-ip", middlewares.ProxySecretHeader + ": " + testProxySecret},
			wantIP:     remote,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			_, api := humatest.New(t)
			api.UseMiddleware(middlewares.NewClientIPMiddleware(tt.configured))
			huma.Register(api, huma.Operation{Method: http.MethodGet, Path: "/ip"},
				func(ctx context.Context, _ *struct{}) (*ipOutput, error) {
					out := &ipOutput{}
					out.Body.IP = session.ClientIPFrom(ctx)
					return out, nil
				})

			resp := api.Get("/ip", tt.headers...)

			require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)
			assert.JSONEq(t, `{"ip":"`+tt.wantIP+`"}`, resp.Body.String())
		})
	}
}
