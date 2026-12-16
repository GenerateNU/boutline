package test

import (
	"context"
	"fmt"
	"sync"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/demo"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/session"

	"github.com/google/uuid"
)

var (
	TestAdminID    = uuid.New()
	TestRefereeID  = uuid.New()
	TestOutsiderID = uuid.New()
)

const (
	TestAdminEmail    = "admin@example.com"
	TestRefereeEmail  = "jordan.lee@boutline.dev"
	TestOutsiderEmail = "someone@example.com"
)

var TestNow = time.Date(2026, time.December, 7, 12, 0, 0, 0, time.UTC)

func SignedIn(ctx context.Context) context.Context {
	return session.WithUserID(ctx, TestAdminID)
}

var _ demo.DemoRepository = (*FakeDemoRepository)(nil)

type FakeDemoRepository struct {
	mu         sync.Mutex
	Users      map[string]uuid.UUID
	Collisions int   // creates that fail with a taken join code before one succeeds
	Err        error // when set, every create fails with it
	Created    []demo.ScenarioPlan
	Attempts   []string // join code of every create call, taken or not
}

func NewFakeDemoRepository() *FakeDemoRepository {
	return &FakeDemoRepository{Users: map[string]uuid.UUID{
		TestAdminEmail:    TestAdminID,
		TestRefereeEmail:  TestRefereeID,
		TestOutsiderEmail: TestOutsiderID,
	}}
}

func (f *FakeDemoRepository) GetUserIDByEmail(_ context.Context, email string) (uuid.UUID, error) {
	id, ok := f.Users[email]
	if !ok {
		return uuid.Nil, fmt.Errorf("select user by email: %w", errs.ErrNotFound)
	}

	return id, nil
}

func (f *FakeDemoRepository) CreateScenario(_ context.Context, plan demo.ScenarioPlan) error {
	f.mu.Lock()
	defer f.mu.Unlock()

	f.Attempts = append(f.Attempts, plan.Tournament.Code)
	if f.Err != nil {
		return f.Err
	}
	if f.Collisions > 0 {
		f.Collisions--
		return fmt.Errorf("create tournament: %w", errs.ErrDuplicate)
	}
	f.Created = append(f.Created, plan)

	return nil
}

var _ demo.DemoTournamentRepository = (*FakeDemoTournamentRepository)(nil)

// FakeDemoTournamentRepository holds the demos as the signed-in caller sees them.
type FakeDemoTournamentRepository struct {
	mu       sync.Mutex
	Rows     []demo.DemoTournamentRow
	Snapshot demo.StorySnapshot
	Resets   []demo.ScenarioPlan
}

func NewFakeDemoTournamentRepository(rows ...demo.DemoTournamentRow) *FakeDemoTournamentRepository {
	return &FakeDemoTournamentRepository{Rows: rows}
}

func (f *FakeDemoTournamentRepository) ListDemoTournaments(_ context.Context, _ uuid.UUID, limit, offset int) ([]demo.DemoTournamentRow, int64, error) {
	total := len(f.Rows)
	start := min(offset, total)
	end := min(start+limit, total)

	return f.Rows[start:end], int64(total), nil
}

func (f *FakeDemoTournamentRepository) GetDemoTournament(_ context.Context, tournamentID, _ uuid.UUID) (demo.DemoTournamentRow, error) {
	for _, row := range f.Rows {
		if row.TournamentID == tournamentID {
			return row, nil
		}
	}

	return demo.DemoTournamentRow{}, fmt.Errorf("select demo tournament: %w", errs.ErrNotFound)
}

func (f *FakeDemoTournamentRepository) GetStorySnapshot(context.Context, demo.DemoTournamentRow) (demo.StorySnapshot, error) {
	return f.Snapshot, nil
}

func (f *FakeDemoTournamentRepository) ResetScenario(_ context.Context, plan demo.ScenarioPlan) error {
	f.mu.Lock()
	defer f.mu.Unlock()

	f.Resets = append(f.Resets, plan)

	return nil
}

func DemoRow(role tournamentuser.TournamentUserRole) demo.DemoTournamentRow {
	return demo.DemoTournamentRow{
		TournamentID: uuid.New(),
		EventID:      uuid.New(),
		Code:         "ABC123",
		Name:         "Demo · Not started · ABC123",
		RefereeID:    TestRefereeID,
		RefereeEmail: TestRefereeEmail,
		Role:         role,
		CreatedAt:    TestNow,
	}
}
