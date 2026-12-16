package utils

import (
	"testing"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
)

func TestWinnerID(t *testing.T) {
	t.Parallel()

	a, b := uuid.New(), uuid.New()
	tests := []struct {
		name      string
		s1, s2    int
		advantage *uuid.UUID
		want      *uuid.UUID
	}{
		{"higher first score wins", 5, 3, nil, &a},
		{"higher second score wins", 3, 5, nil, &b},
		{"higher score beats advantage", 5, 3, &b, &a},
		{"tie goes to advantage", 4, 4, &b, &b},
		{"tie without advantage has no winner", 4, 4, nil, nil},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			assert.Equal(t, tt.want, WinnerID(a, b, tt.s1, tt.s2, tt.advantage))
		})
	}
}
