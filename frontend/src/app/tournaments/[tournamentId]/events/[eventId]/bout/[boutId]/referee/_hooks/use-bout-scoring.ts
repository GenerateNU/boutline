import { CardKind } from "@/types/scoring";

import { doubleTouchBlocker } from "../double-touch-rule";
import {
  canUndo,
  cardsOf,
  competitorIdsOf,
  historyRows,
  optimisticTouches,
  preOvertimeCount,
  scoringPhase,
  tally,
} from "../tally-helper";

import { useMatchup } from "./use-matchup";
import { useScoreHistory } from "./use-score-history";
import { useScoringActions } from "./use-scoring-actions";

export function useBoutScoring(boutId: string, eventId: string) {
  const { history, refreshHistory } = useScoreHistory(boutId);
  const { matchup, scores, confirmed, setConfirmed, setBout, loadError } = useMatchup(boutId, eventId, refreshHistory);
  const {
    pending,
    error: queueError,
    submit,
  } = useScoringActions({ boutId, matchup, confirmed, setConfirmed, setBout, refreshHistory });

  const competitorIds = matchup ? competitorIdsOf(matchup.bout) : null;
  const touches = competitorIds ? optimisticTouches(scores, pending, competitorIds) : [];

  const advantageId = matchup?.bout.advantage_competitor_id ?? null;
  const inOvertime = matchup?.bout.overtime_started_at != null;
  const result =
    matchup && competitorIds ? tally(touches, competitorIds, matchup.bout.points_to_win, advantageId) : null;
  const phase = matchup && result ? scoringPhase(matchup.bout.status, result, pending) : null;
  const undoable =
    phase !== null &&
    canUndo(phase, touches.length - preOvertimeCount(scores, matchup?.bout.overtime_started_at ?? null));
  const doubleBlocker =
    matchup && result ? doubleTouchBlocker(result.scores, matchup.bout.points_to_win, inOvertime) : null;
  const starting = pending.some((action) => action.kind === "start");
  const startingOvertime = pending.some((action) => action.kind === "overtime");
  const isTied = result !== null && result.scores[0] === result.scores[1];

  return {
    matchup,
    error: matchup ? queueError : loadError,
    phase,
    starting,
    // TODO: restore the referee gate once the fallback scorer is removed.
    // canScore: refereeId !== null,
    // canUndo: refereeId !== null && !locked && touches.length > 0,
    canUndo: undoable,
    tally: result,
    advantageId,
    inOvertime,
    startingOvertime,
    canDoubleTouch: matchup?.weapon === "epee",
    doubleTouchBlocker: doubleBlocker,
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
    doubleTouch: () => {
      if (phase?.kind === "scoring" && doubleBlocker === null) {
        submit({ kind: "double" });
      }
    },
    card: (competitorId: string, card: CardKind) => {
      if (phase?.kind === "scoring") {
        submit({ kind: "card", card, competitorId });
      }
    },
    startOvertime: () => {
      if (phase?.kind === "scoring" && !inOvertime && isTied && pending.length === 0) {
        submit({ kind: "overtime" });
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
