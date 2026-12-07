package middlewares_test

import (
	"context"
	"net/http"
	"strings"
	"testing"

	"boutline/internal/server/middlewares"
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/stretchr/testify/assert"
)

type codesOutput struct {
	Body struct {
		Codes []string `json:"codes"`
	}
}

func TestUnlockedCodesMiddleware(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name   string
		cookie string
		want   string
	}{
		{name: "no cookie", want: `{"codes":[]}`},
		{name: "cookie", cookie: "boutline_unlocked_tournaments=w9txh3.AB2CDE", want: `{"codes":["W9TXH3","AB2CDE"]}`},
		{
			name:   "malformed unrelated cookie beside a valid one",
			cookie: "bad name=x; boutline_unlocked_tournaments=W9TXH3",
			want:   `{"codes":["W9TXH3"]}`,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			_, api := humatest.New(t)
			api.UseMiddleware(middlewares.NewUnlockedCodesMiddleware())
			huma.Register(api, huma.Operation{OperationID: "codes", Method: http.MethodGet, Path: "/codes"},
				func(ctx context.Context, _ *struct{}) (*codesOutput, error) {
					out := &codesOutput{}
					out.Body.Codes = append([]string{}, session.UnlockedCodesFrom(ctx)...)
					return out, nil
				})

			var args []any
			if tt.cookie != "" {
				args = append(args, "Cookie: "+tt.cookie)
			}
			resp := api.Get("/codes", args...)

			assert.Equal(t, http.StatusOK, resp.Code)
			assert.JSONEq(t, tt.want, strings.TrimSpace(resp.Body.String()))
		})
	}
}
