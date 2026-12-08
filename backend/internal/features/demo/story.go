package demo

import (
	"boutline/internal/features/event"
	"boutline/internal/features/poolstage"

	"github.com/google/uuid"
)

// StoryStage is how far a demo has got, for the guide shown to presenters.
type StoryStage string

const (
	StoryStageSetup     StoryStage = "setup"
	StoryStagePools     StoryStage = "pools"
	StoryStagePoolsDone StoryStage = "pools_done"
	StoryStageTableau   StoryStage = "tableau"
	StoryStageFinal     StoryStage = "final"
	StoryStageFinished  StoryStage = "finished"
)

const finalRoundSize = 2

type NextBout struct {
	BoutID    uuid.UUID
	PoolID    *uuid.UUID
	RoundSize *int
}

// StorySnapshot is the few facts of a demo event that decide its stage. The next bouts are
// the first not-ended ones: active first, then pool slot and number, or round size descending and slot.
type StorySnapshot struct {
	EventStatus     string
	PoolStageStatus *string
	NextPoolBout    *NextBout
	TableauBouts    int
	NextTableauBout *NextBout
}

// DeriveStory names the stage of a demo and where its presenter should go next.
func DeriveStory(s StorySnapshot) (StoryStage, Focus) {
	if s.EventStatus == string(event.EventStatusEnded) {
		return StoryStageFinished, Focus{}
	}

	if s.TableauBouts > 0 {
		next := s.NextTableauBout
		if next == nil {
			return StoryStageFinished, Focus{}
		}
		stage := StoryStageTableau
		if next.RoundSize != nil && *next.RoundSize == finalRoundSize {
			stage = StoryStageFinal
		}

		return stage, Focus{BoutID: &next.BoutID}
	}

	if s.PoolStageStatus == nil || *s.PoolStageStatus == string(poolstage.PoolStageStatusUpcoming) {
		return StoryStageSetup, Focus{}
	}

	if s.NextPoolBout != nil {
		return StoryStagePools, Focus{PoolID: s.NextPoolBout.PoolID, BoutID: &s.NextPoolBout.BoutID}
	}

	return StoryStagePoolsDone, Focus{}
}
