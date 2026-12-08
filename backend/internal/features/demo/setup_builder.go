package demo

import (
	"fmt"
	"time"

	"boutline/internal/features/competitor"
	"boutline/internal/features/event"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"

	"github.com/google/uuid"
)

const (
	eventName = "Men's Épée"
	// Check-in leaves the weakest fencers out of the not-started scenario.
	checkedInWhenCreated = 20
)

// buildSetup returns the tournament, its event and its competitors, created at createdAt.
func buildSetup(in PlanInput, createdAt time.Time, active bool) ScenarioPlan {
	tournamentID, eventID := uuid.New(), uuid.New()
	var memberships []tournamentuser.TournamentUser
	if in.Existing != nil {
		tournamentID, eventID = in.Existing.TournamentID, in.Existing.EventID
	} else {
		memberships = []tournamentuser.TournamentUser{
			{UserID: in.AdminID, TournamentID: tournamentID, Role: tournamentuser.TournamentUserRoleAdmin, CreatedAt: createdAt, UpdatedAt: createdAt},
		}
		if in.RefereeID != in.AdminID {
			memberships = append(memberships, tournamentuser.TournamentUser{
				UserID: in.RefereeID, TournamentID: tournamentID, Role: tournamentuser.TournamentUserRoleReferee, CreatedAt: createdAt, UpdatedAt: createdAt,
			})
		}
	}

	startTime := in.Now.Add(time.Hour)
	status := tournament.TournamentStatusPending
	var startedAt *time.Time
	if active {
		startTime = createdAt.Add(50 * time.Minute)
		status = tournament.TournamentStatusActive
		startedAt = &startTime
	}

	spec := scenarioSpecs[in.Scenario]
	t := tournament.Tournament{
		ID:          tournamentID,
		Name:        fmt.Sprintf("Demo · %s · %s", spec.label, in.Code),
		Visibility:  tournament.TournamentVisibilityPrivate,
		Code:        in.Code,
		Status:      status,
		CreatedBy:   in.AdminID,
		StartTime:   &startTime,
		StartedAt:   startedAt,
		CreatedAt:   createdAt,
		UpdatedAt:   createdAt,
		Memberships: memberships,
	}

	e := event.Event{
		ID:           eventID,
		TournamentID: tournamentID,
		Format:       event.EventFormatPoolThenDirectElimination,
		Name:         eventName,
		Status:       event.EventStatusUpcoming,
		Type:         ptr(event.EventTypeIndividual),
		Weapon:       ptr(event.EventWeaponEpee),
		Gender:       ptr(event.EventGenderMale),
		AgeCategory:  ptr(event.EventAgeCategorySenior),
		RatingLimit:  ptr(event.EventRatingLimitOpen),
		StartTime:    &startTime,
		CreatedAt:    createdAt,
		UpdatedAt:    createdAt,
	}

	return ScenarioPlan{Scenario: in.Scenario, RefereeID: in.RefereeID, Tournament: t, Event: e, Competitors: buildCompetitors(e, createdAt, in.Scenario)}
}

func buildCompetitors(e event.Event, createdAt time.Time, scenario Scenario) []competitor.Competitor {
	checkedIn := createdAt.Add(30 * time.Minute)
	competitors := make([]competitor.Competitor, len(roster))
	for i, fencer := range roster {
		club := clubs[i%len(clubs)]
		competitors[i] = competitor.Competitor{
			ID:           uuid.New(),
			EventID:      e.ID,
			TournamentID: e.TournamentID,
			FirstName:    fencer.firstName,
			LastName:     fencer.lastName,
			Gender:       competitor.GenderM,
			Birthdate:    time.Date(1988+i, time.March, 1+i, 0, 0, 0, 0, time.UTC),
			Division:     "Open",
			Rating:       fencer.rating,
			PrimaryClub:  &club,
			Team:         club,
			CreatedAt:    createdAt,
			UpdatedAt:    createdAt,
		}
		if scenario != ScenarioCreated || i < checkedInWhenCreated {
			competitors[i].CheckedInAt = &checkedIn
		}
	}

	return competitors
}
