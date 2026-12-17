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
const TableauMaxEventIDs = 100

type EventLookup interface {
	GetVisibleEventByID(ctx context.Context, id uuid.UUID) (*event.Event, error)
	ListVisibleEventIDs(ctx context.Context, ids []uuid.UUID) ([]uuid.UUID, error)
}

type TableauService interface {
	GetTableau(ctx context.Context, input *TableauInput) (*TableauOutput, error)
	ListTableaus(ctx context.Context, input *TableauListInput) (*TableauListOutput, error)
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

func (s *tableauService) ListTableaus(ctx context.Context, input *TableauListInput) (*TableauListOutput, error) {
	ids, err := utils.ParseUUIDList(input.EventIDs, "event_ids")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if len(ids) == 0 {
		return nil, errs.HumaError(errs.Public("provide event_ids", errs.ErrInvalidInput))
	}
	if len(ids) > TableauMaxEventIDs {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("event_ids must not contain more than %d values", TableauMaxEventIDs), errs.ErrInvalidInput))
	}

	visible, err := s.events.ListVisibleEventIDs(ctx, ids)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list visible events: %w", err))
	}
	if len(visible) == 0 {
		return &TableauListOutput{Body: TableauListBody{Data: []EventTableauResponse{}}}, nil
	}

	latest, err := s.repo.ListLatestTableaus(ctx, visible)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list tableaus: %w", err))
	}
	drawnByEvent := make(map[uuid.UUID]TableauRow, len(latest))
	var toLoad []TableauRow
	for _, row := range latest {
		drawnByEvent[row.EventID] = row
		if row.EntryCount > 0 {
			toLoad = append(toLoad, row)
		}
	}

	bodies, err := s.tableaus.LoadTableaus(ctx, toLoad)
	if err != nil {
		return nil, errs.HumaError(err)
	}
	bodyByEvent := make(map[uuid.UUID]TableauBody, len(toLoad))
	for i, row := range toLoad {
		bodyByEvent[row.EventID] = bodies[i]
	}

	visibleSet := make(map[uuid.UUID]struct{}, len(visible))
	for _, id := range visible {
		visibleSet[id] = struct{}{}
	}

	data := make([]EventTableauResponse, 0, len(visible))
	for _, id := range ids {
		if _, ok := visibleSet[id]; !ok {
			continue
		}
		// Delete so a repeated id is answered once.
		delete(visibleSet, id)

		body, ok := bodyByEvent[id]
		if !ok {
			body = TableauBody{Rounds: []RoundResponse{}}
		}
		data = append(data, EventTableauResponse{EventID: id.String(), TableauBody: body})
	}

	return &TableauListOutput{Body: TableauListBody{Data: data}}, nil
}
