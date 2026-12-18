package utils

import (
	"errors"
	"fmt"
	"net/http"
	"testing"

	"boutline/internal/errs"

	"github.com/stretchr/testify/assert"
	"gorm.io/gorm"
)

func TestTranslateWriteError(t *testing.T) {
	t.Parallel()

	messages := ConstraintMessages{
		Duplicate:  "a bout with this number already exists",
		ForeignKey: "tournament_id does not reference an existing record",
		Check:      "bout fields violate a constraint",
	}

	tests := []struct {
		name       string
		messages   ConstraintMessages
		err        error
		wantStatus int
		wantMsg    string
	}{
		{
			name:       "duplicate key uses the given message",
			messages:   messages,
			err:        fmt.Errorf("%w: boom", gorm.ErrDuplicatedKey),
			wantStatus: http.StatusConflict,
			wantMsg:    "a bout with this number already exists",
		},
		{
			name:       "foreign key violation uses the given message",
			messages:   messages,
			err:        fmt.Errorf("%w: boom", gorm.ErrForeignKeyViolated),
			wantStatus: http.StatusBadRequest,
			wantMsg:    "tournament_id does not reference an existing record",
		},
		{
			name:       "check constraint violation uses the given message",
			messages:   messages,
			err:        fmt.Errorf("%w: boom", gorm.ErrCheckConstraintViolated),
			wantStatus: http.StatusBadRequest,
			wantMsg:    "bout fields violate a constraint",
		},
		{
			name:       "duplicate key without a message falls back to the sentinel",
			err:        fmt.Errorf("%w: boom", gorm.ErrDuplicatedKey),
			wantStatus: http.StatusConflict,
			wantMsg:    errs.ErrDuplicate.Error(),
		},
		{
			name:       "foreign key violation without a message falls back to the sentinel",
			err:        fmt.Errorf("%w: boom", gorm.ErrForeignKeyViolated),
			wantStatus: http.StatusBadRequest,
			wantMsg:    errs.ErrInvalidInput.Error(),
		},
		{
			name:       "unrelated error stays internal",
			messages:   messages,
			err:        errors.New("connection refused"),
			wantStatus: http.StatusInternalServerError,
			wantMsg:    "internal server error",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			err := TranslateWriteError("create bout", tt.messages, tt.err)

			assert.Equal(t, tt.wantStatus, errs.StatusFor(err))
			assert.Equal(t, tt.wantMsg, errs.ClientMessage(err))
			assert.ErrorContains(t, err, "create bout: ")
			assert.ErrorIs(t, err, tt.err)
		})
	}
}

func TestTranslateReadError(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		err        error
		wantStatus int
		wantMsg    string
	}{
		{
			name:       "missing record becomes not found",
			err:        fmt.Errorf("%w: boom", gorm.ErrRecordNotFound),
			wantStatus: http.StatusNotFound,
			wantMsg:    errs.ErrNotFound.Error(),
		},
		{
			name:       "unrelated error stays internal",
			err:        errors.New("connection refused"),
			wantStatus: http.StatusInternalServerError,
			wantMsg:    "internal server error",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			err := TranslateReadError("select bout", tt.err)

			assert.Equal(t, tt.wantStatus, errs.StatusFor(err))
			assert.Equal(t, tt.wantMsg, errs.ClientMessage(err))
			assert.ErrorContains(t, err, "select bout: ")
		})
	}
}

func TestTranslateDeleteError(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name            string
		conflictMessage string
		err             error
		wantStatus      int
		wantMsg         string
	}{
		{
			name:            "still-referenced row becomes a conflict",
			conflictMessage: "a bout with scoring cannot be deleted",
			err:             fmt.Errorf("%w: boom", gorm.ErrForeignKeyViolated),
			wantStatus:      http.StatusConflict,
			wantMsg:         "a bout with scoring cannot be deleted",
		},
		{
			name:       "still-referenced row without a message falls back to the sentinel",
			err:        fmt.Errorf("%w: boom", gorm.ErrForeignKeyViolated),
			wantStatus: http.StatusConflict,
			wantMsg:    errs.ErrConflict.Error(),
		},
		{
			name:            "unrelated error stays internal",
			conflictMessage: "a bout with scoring cannot be deleted",
			err:             errors.New("connection refused"),
			wantStatus:      http.StatusInternalServerError,
			wantMsg:         "internal server error",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			err := TranslateDeleteError("delete bout", tt.conflictMessage, tt.err)

			assert.Equal(t, tt.wantStatus, errs.StatusFor(err))
			assert.Equal(t, tt.wantMsg, errs.ClientMessage(err))
			assert.ErrorContains(t, err, "delete bout: ")
			assert.ErrorIs(t, err, tt.err)
		})
	}
}
