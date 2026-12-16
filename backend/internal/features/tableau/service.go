package tableau

import (
	"context"
	"errors"
	"fmt"

	"boutline/internal/errs"
	"boutline/internal/features/event"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

// EventLookup is the subset of the EventRepository interface needed here.
type EventLookup interface {
	GetVisibleEventByID(ctx context.Context, id uuid.UUID) (*event.Event, error)
}

type TableauService interface {
	GetTableau(ctx context.Context, input *TableauInput) (*TableauOutput, error)
}

type tableauService struct {
	repo     TableauRepository
	events   EventLookup
	tableaus TableauLoader
}

func NewTableauService(repo TableauRepository, events EventLookup, tableaus TableauLoader) TableauService {
	return &tableauService{repo: repo, events: events, tableaus: tableaus}
}

func (s *tableauService) GetTableau(ctx context.Context, input *TableauInput) (*TableauOutput, error) {
	eventID, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if _, err := s.events.GetVisibleEventByID(ctx, eventID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("get event: %w", err))
	}

	drawn, err := s.repo.GetLatestTableau(ctx, eventID)
	if err != nil {
		if errors.Is(err, errs.ErrNotFound) {
			return &TableauOutput{Body: TableauBody{Rounds: []RoundResponse{}}}, nil
		}
		return nil, errs.HumaError(fmt.Errorf("get tableau: %w", err))
	}
	if drawn.EntryCount == 0 {
		return &TableauOutput{Body: TableauBody{Rounds: []RoundResponse{}}}, nil
	}

	body, err := s.tableaus.LoadTableau(ctx, *drawn)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	return &TableauOutput{Body: body}, nil
}
