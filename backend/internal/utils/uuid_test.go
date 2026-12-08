package utils

import (
	"net/http"
	"testing"

	"boutline/internal/errs"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestParseClearableUUID(t *testing.T) {
	t.Parallel()

	id := uuid.MustParse("11111111-1111-1111-1111-111111111111")
	empty, valid, bad := "", id.String(), "2"

	tests := []struct {
		name       string
		raw        *string
		want       *uuid.UUID
		wantStatus int // 0 means no error
	}{
		{name: "absent leaves the value"},
		{name: "empty clears it", raw: &empty, want: &uuid.Nil},
		{name: "a valid id sets it", raw: &valid, want: &id},
		{name: "anything else is rejected", raw: &bad, wantStatus: http.StatusBadRequest},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			got, err := ParseClearableUUID(tt.raw, "referee_id")
			if tt.wantStatus != 0 {
				assert.Equal(t, tt.wantStatus, errs.StatusFor(err))
				return
			}
			require.NoError(t, err)
			assert.Equal(t, tt.want, got)
		})
	}
}

func TestNullableUUID(t *testing.T) {
	t.Parallel()

	id := uuid.New()
	assert.Nil(t, NullableUUID(uuid.Nil))
	assert.Equal(t, id, NullableUUID(id))
}

func TestParseOptionalUUID(t *testing.T) {
	t.Parallel()

	id := uuid.MustParse("11111111-1111-1111-1111-111111111111")

	tests := []struct {
		name       string
		raw        string
		want       *uuid.UUID
		wantStatus int // 0 means no error
	}{
		{name: "empty is unset", raw: ""},
		{name: "a valid id parses", raw: id.String(), want: &id},
		{name: "anything else is rejected", raw: "2", wantStatus: http.StatusBadRequest},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			got, err := ParseOptionalUUID(tt.raw, "pool")
			if tt.wantStatus != 0 {
				assert.Equal(t, tt.wantStatus, errs.StatusFor(err))
				assert.Equal(t, "pool must be a valid uuid", errs.ClientMessage(err))
				return
			}
			require.NoError(t, err)
			assert.Equal(t, tt.want, got)
		})
	}
}

func TestParseUUIDList(t *testing.T) {
	t.Parallel()

	idA := "11111111-1111-1111-1111-111111111111"
	idB := "22222222-2222-2222-2222-222222222222"

	tests := []struct {
		name       string
		raw        string
		want       []uuid.UUID
		wantErr    bool
		wantErrMsg string
	}{
		{
			name: "empty string",
			raw:  "",
			want: nil,
		},
		{
			name:       "only commas",
			raw:        ",,,",
			wantErr:    true,
			wantErrMsg: "ids must contain at least one valid uuid",
		},
		{
			name: "whitespace-padded single id",
			raw:  "  " + idA + "  ",
			want: []uuid.UUID{uuid.MustParse(idA)},
		},
		{
			name: "several valid ids in order",
			raw:  idA + "," + idB,
			want: []uuid.UUID{uuid.MustParse(idA), uuid.MustParse(idB)},
		},
		{
			name: "duplicate ids pass through unchanged",
			raw:  idA + "," + idA,
			want: []uuid.UUID{uuid.MustParse(idA), uuid.MustParse(idA)},
		},
		{
			name:       "one invalid element among valid ones",
			raw:        idA + ",not-a-uuid," + idB,
			wantErr:    true,
			wantErrMsg: "ids must be a valid uuid",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			got, err := ParseUUIDList(tt.raw, "ids")

			if tt.wantErr {
				require.Error(t, err)
				assert.Equal(t, http.StatusBadRequest, errs.StatusFor(err))
				assert.Equal(t, tt.wantErrMsg, errs.ClientMessage(err))
				assert.Nil(t, got)
				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.want, got)
		})
	}
}
