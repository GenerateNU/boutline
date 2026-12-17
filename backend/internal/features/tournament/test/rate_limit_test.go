package test

import (
	"context"
	"net/http"
	"testing"
	"time"

	"boutline/internal/features/tournament"
	"boutline/internal/ratelimit"
	"boutline/internal/ratelimit/ratelimittest"
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// codeLookupStub answers every code lookup with a miss; the wrapper must count
// misses too, or the code space could be enumerated.
type codeLookupStub struct {
	tournament.TournamentService
}

func (codeLookupStub) GetTournamentByCode(context.Context, *tournament.TournamentCodeInput) (*tournament.TournamentCodeOutput, error) {
	return nil, huma.Error404NotFound("not found")
}

func TestRateLimitedCodeLookup(t *testing.T) {
	t.Parallel()

	service := tournament.NewRateLimitedTournamentService(
		codeLookupStub{},
		ratelimit.NewGuard(ratelimittest.NewCounter()),
		ratelimit.Rule{Limit: 3, Window: time.Minute},
	)
	lookup := func(ip string) int {
		_, err := service.GetTournamentByCode(session.WithClientIP(t.Context(), ip),
			&tournament.TournamentCodeInput{Code: "ABC234"})
		var status huma.StatusError
		require.ErrorAs(t, err, &status)
		return status.GetStatus()
	}

	for i := range 3 {
		assert.Equal(t, http.StatusNotFound, lookup("198.51.100.1"), "lookup %d", i+1)
	}
	assert.Equal(t, http.StatusTooManyRequests, lookup("198.51.100.1"))
	assert.Equal(t, http.StatusNotFound, lookup("198.51.100.2"), "another IP has its own count")
}
