import { CardKind } from "@/types/scoring";

import {
  canUndo,
  cardsOf,
  competitorIdsOf,
  historyRows,
  optimisticTouches,
  scoringPhase,
  tally,
} from "../tally-helper";

import { useMatchup } from "./use-matchup";
import { useScoreHistory } from "./use-score-history";
import { ClockMode } from "../_types/clock-mode";

import { useScoringActions } from "./use-scoring-actions";
import { useTimingChoice } from "./use-timing-choice";

export function useBoutScoring(boutId: string, clockMode: ClockMode | null) {
  const { history, refreshHistory } = useScoreHistory(boutId);
  const { matchup, scores, confirmed, setConfirmed, setBout, loadError } = useMatchup(boutId, refreshHistory);
  const {
    pending,
    error: queueError,
    submit,
  } = useScoringActions({ boutId, matchup, confirmed, setConfirmed, setBout, refreshHistory });

  const timingFailed = useTimingChoice(matchup?.bout ?? null, clockMode, setBout);

  const competitorIds = matchup ? competitorIdsOf(matchup.bout) : null;
  const touches = competitorIds ? optimisticTouches(scores, pending, competitorIds) : [];

  const result = matchup && competitorIds ? tally(touches, competitorIds, matchup.bout.points_to_win) : null;
  const phase = matchup && result ? scoringPhase(matchup.bout.status, result, pending) : null;
  const undoable = phase !== null && canUndo(phase, touches.length);
  const starting = pending.some((action) => action.kind === "start");

  return {
    matchup,
    error: matchup ? queueError : loadError,
    phase,
    starting,
    timingFailed,
    // TODO: restore the referee gate once the fallback scorer is removed.
    // canScore: refereeId !== null,
    // canUndo: refereeId !== null && !locked && touches.length > 0,
    canUndo: undoable,
    tally: result,
    history: historyRows(history, pending),
    cardsOf: (competitorId: string) => cardsOf(touches, competitorId),
    start: () => {
      if (phase?.kind === "not-started" && !starting) {
        submit({ kind: "start" });
      }
    },
    touch: (competitorId: string) => {
      if (phase?.kind === "scoring") {
        submit({ kind: "touch", competitorId });
      }
    },
    card: (competitorId: string, card: CardKind) => {
      if (phase?.kind === "scoring") {
        submit({ kind: "card", card, competitorId });
      }
    },
    undo: () => {
      if (undoable) {
        submit({ kind: "undo" });
      }
    },
    end: () => {
      if ((phase?.kind === "scoring" || phase?.kind === "decided") && pending.length === 0) {
        submit({ kind: "end" });
      }
    },
  };
}
