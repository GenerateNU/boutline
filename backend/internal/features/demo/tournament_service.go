package demo

import (
	"context"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/session"

	"github.com/google/uuid"
)

const resetRefusal = "only the tournament's admins can reset a demo"

type DemoTournamentService interface {
	ListDemoTournaments(ctx context.Context, input *ListDemoTournamentsInput) (*ListDemoTournamentsOutput, error)
	GetDemoTournament(ctx context.Context, input *DemoTournamentInput) (*DemoTournamentOutput, error)
	ResetDemoTournament(ctx context.Context, input *ResetDemoInput) (*ScenarioOutput, error)
}

type demoTournamentService struct {
	repo DemoTournamentRepository
	now  func() time.Time
}

func NewDemoTournamentService(repo DemoTournamentRepository, now func() time.Time) DemoTournamentService {
	return &demoTournamentService{repo: repo, now: now}
}

func callerID(ctx context.Context) (uuid.UUID, error) {
	userID, ok := session.UserIDFrom(ctx)
	if !ok {
		return uuid.Nil, errs.HumaError(errs.Public("sign in to use demo tools", errs.ErrForbidden))
	}

	return userID, nil
}

func (s *demoTournamentService) ListDemoTournaments(ctx context.Context, input *ListDemoTournamentsInput) (*ListDemoTournamentsOutput, error) {
	userID, err := callerID(ctx)
	if err != nil {
		return nil, err
	}

	rows, total, err := s.repo.ListDemoTournaments(ctx, userID, input.Limit, input.Offset)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list demo tournaments: %w", err))
	}

	data := make([]DemoTournamentSummary, len(rows))
	for i, row := range rows {
		data[i] = newDemoTournamentSummary(row)
	}

	return &ListDemoTournamentsOutput{Body: DemoTournamentList{Data: data, Total: total, Limit: input.Limit, Offset: input.Offset}}, nil
}

func (s *demoTournamentService) GetDemoTournament(ctx context.Context, input *DemoTournamentInput) (*DemoTournamentOutput, error) {
	userID, err := callerID(ctx)
	if err != nil {
		return nil, err
	}
	row, err := s.findDemo(ctx, userID, input.ID)
	if err != nil {
		return nil, err
	}

	snapshot, err := s.repo.GetStorySnapshot(ctx, row)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get demo story: %w", err))
	}
	stage, focus := DeriveStory(snapshot)

	return &DemoTournamentOutput{Body: DemoTournamentState{
		DemoTournamentSummary: newDemoTournamentSummary(row),
		Stage:                 stage,
		Focus:                 newFocusResponse(focus),
		CanReset:              row.Role == tournamentuser.TournamentUserRoleAdmin,
	}}, nil
}

func (s *demoTournamentService) ResetDemoTournament(ctx context.Context, input *ResetDemoInput) (*ScenarioOutput, error) {
	userID, err := callerID(ctx)
	if err != nil {
		return nil, err
	}
	row, err := s.findDemo(ctx, userID, input.ID)
	if err != nil {
		return nil, err
	}
	if row.Role != tournamentuser.TournamentUserRoleAdmin {
		return nil, errs.HumaError(errs.Public(resetRefusal, errs.ErrForbidden))
	}

	plan, err := PlanScenario(PlanInput{
		Scenario: input.Body.Scenario, AdminID: userID, RefereeID: row.RefereeID, Code: row.Code, Now: s.now(),
		Existing: &ExistingTournament{TournamentID: row.TournamentID, EventID: row.EventID},
	})
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := s.repo.ResetScenario(ctx, plan); err != nil {
		return nil, errs.HumaError(fmt.Errorf("reset demo tournament: %w", err))
	}

	return &ScenarioOutput{Body: newScenarioResponse(plan, row.RefereeEmail)}, nil
}

// findDemo returns the demo for the caller, or a 404 whether it is no demo or the caller is not its staff.
func (s *demoTournamentService) findDemo(ctx context.Context, userID uuid.UUID, rawID string) (DemoTournamentRow, error) {
	tournamentID, err := uuid.Parse(rawID)
	if err != nil {
		return DemoTournamentRow{}, errs.HumaError(fmt.Errorf("parse tournament id: %w", errs.ErrInvalidInput))
	}

	row, err := s.repo.GetDemoTournament(ctx, tournamentID, userID)
	if err != nil {
		return DemoTournamentRow{}, errs.HumaError(fmt.Errorf("get demo tournament: %w", err))
	}

	return row, nil
}
