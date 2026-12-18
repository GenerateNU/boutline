package tests

import (
	"net/http"
	"testing"

	"boutline/internal/server"
	"boutline/internal/tests/testkit"
	"boutline/internal/tests/testkit/fakes"
)

func TestDemoToolsFlag(t *testing.T) {
	t.Parallel()

	disabledConfig := fakes.TestConfiguration()
	disabledConfig.App.DemoToolsEnabled = false
	disabledApp := server.CreateApp(disabledConfig, nil, nil)

	tests := []struct {
		name       string
		enabled    bool
		route      string
		method     testkit.HTTPMethod
		wantStatus int
	}{
		// Mounted, so a signed-out caller reaches the handler's sign-in check.
		{"demo tournaments are mounted when on", true, "/api/v1/demo/tournaments", testkit.GET, http.StatusForbidden},
		{"scenarios aren't mounted when off", false, "/api/v1/demo/scenarios", testkit.POST, http.StatusNotFound},
		{"demo tournaments aren't mounted when off", false, "/api/v1/demo/tournaments", testkit.GET, http.StatusNotFound},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			app := disabledApp
			if tt.enabled {
				app = fakes.GetSharedTestApp()
			}
			testkit.New(t).
				Request(testkit.Request{App: app, Route: tt.route, Method: tt.method}).
				AssertStatus(tt.wantStatus)
		})
	}
}
