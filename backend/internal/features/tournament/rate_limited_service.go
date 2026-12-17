package tournament

import (
	"context"

	"boutline/internal/ratelimit"
	"boutline/internal/session"
)

type rateLimitedTournamentService struct {
	TournamentService
	guard *ratelimit.Guard
	perIP ratelimit.Rule
}

// NewRateLimitedTournamentService limits join-code lookups per IP, hits and
// misses alike, so the code space can't be enumerated.
func NewRateLimitedTournamentService(inner TournamentService, guard *ratelimit.Guard, perIP ratelimit.Rule) TournamentService {
	return &rateLimitedTournamentService{TournamentService: inner, guard: guard, perIP: perIP}
}

func (s *rateLimitedTournamentService) GetTournamentByCode(
	ctx context.Context,
	input *TournamentCodeInput,
) (*TournamentCodeOutput, error) {
	if ip := session.ClientIPFrom(ctx); ip != "" {
		if err := s.guard.Take(ctx, "ratelimit:code:ip:"+ip, s.perIP); err != nil {
			return nil, err
		}
	}

	return s.TournamentService.GetTournamentByCode(ctx, input)
}
