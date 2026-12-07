package errs_test

import (
	"errors"
	"fmt"
	"net/http"
	"testing"

	"boutline/internal/errs"

	"github.com/stretchr/testify/assert"
)

func TestStatusForAndClientMessage(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name        string
		err         error
		wantStatus  int
		wantMessage string
	}{
		{
			name:        "not found sentinel",
			err:         errs.ErrNotFound,
			wantStatus:  http.StatusNotFound,
			wantMessage: "not found",
		},
		{
			name:        "duplicate sentinel",
			err:         errs.ErrDuplicate,
			wantStatus:  http.StatusConflict,
			wantMessage: "already exists",
		},
		{
			name:        "invalid input sentinel",
			err:         errs.ErrInvalidInput,
			wantStatus:  http.StatusBadRequest,
			wantMessage: "invalid input",
		},
		{
			name:        "conflict sentinel",
			err:         errs.ErrConflict,
			wantStatus:  http.StatusConflict,
			wantMessage: "conflict",
		},
		{
			name:        "forbidden sentinel",
			err:         errs.ErrForbidden,
			wantStatus:  http.StatusForbidden,
			wantMessage: "forbidden",
		},
		{
			name:        "sentinel wrapped by fmt.Errorf",
			err:         fmt.Errorf("find example: %w", errs.ErrNotFound),
			wantStatus:  http.StatusNotFound,
			wantMessage: "not found",
		},
		{
			name:        "error wrapping Public",
			err:         fmt.Errorf("create example: %w", errs.Public("name must not be blank", errs.ErrInvalidInput)),
			wantStatus:  http.StatusBadRequest,
			wantMessage: "name must not be blank",
		},
		{
			name:        "bare APIError",
			err:         errs.NewAPIError(http.StatusBadGateway, errors.New("location search timed out")),
			wantStatus:  http.StatusBadGateway,
			wantMessage: "location search timed out",
		},
		{
			name:        "APIError wrapped by fmt.Errorf",
			err:         fmt.Errorf("suggest locations: %w", errs.NewAPIError(http.StatusBadGateway, errors.New("location search is unavailable"))),
			wantStatus:  http.StatusBadGateway,
			wantMessage: "location search is unavailable",
		},
		{
			name: "Public wrapping an APIError wins with its own message",
			err: errs.Public("location search is unavailable",
				errs.NewAPIError(http.StatusBadGateway, errors.New("upstream timed out"))),
			wantStatus:  http.StatusBadGateway,
			wantMessage: "location search is unavailable",
		},
		{
			name:        "unrecognised error falls back to a generic 500",
			err:         errors.New("boom"),
			wantStatus:  http.StatusInternalServerError,
			wantMessage: "internal server error",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			assert.Equal(t, tt.wantStatus, errs.StatusFor(tt.err))
			assert.Equal(t, tt.wantMessage, errs.ClientMessage(tt.err))
		})
	}
}
