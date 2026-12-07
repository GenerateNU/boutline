package demo

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/tournament"
	"boutline/internal/session"
)

// A taken join code is retried with a fresh one, as tournament create does.
const maxCodeAttempts = 5

// Only seeded demo accounts or the caller can be made referee, so no one is enrolled unasked.
const (
	demoAccountDomain = "@boutline.dev"
	refereeRefusal    = "the referee must be your own account or an existing @boutline.dev demo account"
)

type DemoService interface {
	CreateScenario(ctx context.Context, input *ScenarioInput) (*ScenarioOutput, error)
}

type demoService struct {
	repo DemoRepository
	now  func() time.Time
}

func NewDemoService(repo DemoRepository, now func() time.Time) DemoService {
	return &demoService{repo: repo, now: now}
}

func (s *demoService) CreateScenario(ctx context.Context, input *ScenarioInput) (*ScenarioOutput, error) {
	adminID, ok := session.UserIDFrom(ctx)
	if !ok {
		return nil, errs.HumaError(errs.Public("sign in to create a demo scenario", errs.ErrForbidden))
	}

	email := strings.ToLower(strings.TrimSpace(input.Body.RefereeEmail))
	if email == "" {
		email = defaultRefereeEmail
	}
	refereeID, err := s.repo.GetUserIDByEmail(ctx, email)
	if err != nil && !errors.Is(err, errs.ErrNotFound) {
		return nil, errs.HumaError(fmt.Errorf("find referee: %w", err))
	}
	// One answer for unknown and off-limits emails, so it can't probe accounts.
	allowed := err == nil && (strings.HasSuffix(email, demoAccountDomain) || refereeID == adminID)
	if !allowed {
		return nil, errs.HumaError(errs.Public(refereeRefusal, errs.ErrInvalidInput))
	}

	for range maxCodeAttempts {
		code, err := tournament.GenerateTournamentCode()
		if err != nil {
			return nil, errs.HumaError(fmt.Errorf("generate tournament code: %w", err))
		}

		plan, err := PlanScenario(PlanInput{
			Scenario: input.Body.Scenario, AdminID: adminID, RefereeID: refereeID, Code: code, Now: s.now(),
		})
		if err != nil {
			return nil, errs.HumaError(err)
		}

		err = s.repo.CreateScenario(ctx, plan)
		if err == nil {
			return &ScenarioOutput{Body: newScenarioResponse(plan, email)}, nil
		}
		if !errors.Is(err, errs.ErrDuplicate) {
			return nil, errs.HumaError(fmt.Errorf("create demo scenario: %w", err))
		}
	}

	return nil, errs.HumaError(fmt.Errorf("create demo scenario: exhausted %d code attempts", maxCodeAttempts))
}
