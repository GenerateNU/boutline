package pool

import (
	"context"
	"fmt"
	"strings"

	"boutline/internal/errs"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

const (
	PoolSheetMinPageSize     = 1
	PoolSheetDefaultPageSize = 20
	PoolSheetMaxPageSize     = 100
	PoolSheetMaxIDs          = 100
)

type PoolSheetService interface {
	ListPoolSheets(ctx context.Context, input *PoolSheetListInput) (*PoolSheetListOutput, error)
	GetPoolSheetByID(ctx context.Context, input *PoolSheetIDInput) (*PoolSheetOutput, error)
}

type poolSheetService struct {
	repo   PoolSheetRepository
	sheets PoolSheetLoader
}

func NewPoolSheetService(repo PoolSheetRepository, sheets PoolSheetLoader) PoolSheetService {
	return &poolSheetService{repo: repo, sheets: sheets}
}

func (s *poolSheetService) ListPoolSheets(ctx context.Context, input *PoolSheetListInput) (*PoolSheetListOutput, error) {
	filter, err := poolSheetListFilterFrom(input)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	var pools []PoolSheetPoolRow
	var total int64
	var options PoolSheetOptionRows
	err = s.repo.ReadSnapshot(ctx, func(repo PoolSheetRepository) error {
		var err error
		pools, total, err = repo.ListPoolSheets(ctx, filter)
		if err != nil {
			return fmt.Errorf("list pool sheets: %w", err)
		}
		// Only the first page's options are read.
		if filter.Offset > 0 {
			return nil
		}
		options, err = repo.ListPoolSheetOptions(ctx, filter)
		if err != nil {
			return fmt.Errorf("list pool sheet options: %w", err)
		}
		return nil
	})
	if err != nil {
		return nil, errs.HumaError(err)
	}

	// The sheets are read after the list snapshot, so they come from their own cache keys.
	ids := make([]uuid.UUID, 0, len(pools))
	for _, row := range pools {
		ids = append(ids, row.ID)
	}
	data, err := s.sheets.LoadPoolSheets(ctx, ids)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	return &PoolSheetListOutput{Body: PoolSheetListBody{
		Data:    data,
		Total:   total,
		Limit:   filter.Limit,
		Offset:  filter.Offset,
		Options: newPoolSheetListOptions(options),
	}}, nil
}

// poolSheetListFilterFrom lists an event's pools, a tournament's pools, the named pools
// (a viewer's pins, which can span events) or the named pools within an event, but never every pool.
func poolSheetListFilterFrom(input *PoolSheetListInput) (PoolSheetListFilter, error) {
	limit := input.Limit
	if limit <= 0 {
		limit = PoolSheetDefaultPageSize
	}
	filter := PoolSheetListFilter{
		Limit:  utils.Clamp(limit, PoolSheetMinPageSize, PoolSheetMaxPageSize),
		Offset: max(input.Offset, 0),
		Q:      strings.TrimSpace(input.Q),
		Fencer: strings.TrimSpace(input.Fencer),
		Club:   strings.TrimSpace(input.Club),
		Sort:   PoolSheetSort(input.Sort),
	}
	if filter.Sort == "" {
		filter.Sort = PoolSheetSortNumber
	}
	if input.Status != "" {
		status := PoolSheetStatus(input.Status)
		filter.Status = &status
	}
	if input.Number > 0 {
		filter.Number = &input.Number
	}

	if input.EventID != "" {
		eventID, err := utils.ParseUUID(input.EventID, "event_id")
		if err != nil {
			return filter, err
		}
		filter.EventID = &eventID
	}

	if input.TournamentID != "" {
		tournamentID, err := utils.ParseUUID(input.TournamentID, "tournament_id")
		if err != nil {
			return filter, err
		}
		filter.TournamentID = &tournamentID
	}

	ids, err := utils.ParseUUIDList(input.IDs, "ids")
	if err != nil {
		return filter, err
	}
	if len(ids) > PoolSheetMaxIDs {
		return filter, errs.Public(
			fmt.Sprintf("ids must not contain more than %d values", PoolSheetMaxIDs), errs.ErrInvalidInput)
	}
	filter.IDs = ids

	if filter.TournamentID != nil && (filter.EventID != nil || len(filter.IDs) > 0) {
		return filter, errs.Public("tournament_id can't be combined with event_id or ids", errs.ErrInvalidInput)
	}
	if filter.EventID == nil && filter.TournamentID == nil && len(filter.IDs) == 0 {
		return filter, errs.Public("provide event_id, ids or both, or tournament_id alone", errs.ErrInvalidInput)
	}

	return filter, nil
}

func (s *poolSheetService) GetPoolSheetByID(ctx context.Context, input *PoolSheetIDInput) (*PoolSheetOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	// Visibility and 404 are checked uncached before any cached read.
	if _, err := s.repo.GetPoolSheetByID(ctx, id); err != nil {
		return nil, errs.HumaError(fmt.Errorf("get pool sheet: %w", err))
	}
	sheets, err := s.sheets.LoadPoolSheets(ctx, []uuid.UUID{id})
	if err != nil {
		return nil, errs.HumaError(err)
	}

	return &PoolSheetOutput{Body: sheets[0]}, nil
}
