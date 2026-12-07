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

  const bout = matchup?.bout;
  const competitorIds = bout ? competitorIdsOf(bout) : null;
  const touches = competitorIds ? optimisticTouches(scores, pending, competitorIds) : [];
  const result =
    bout && competitorIds ? tally(touches, competitorIds, bout.points_to_win, bout.advantage_competitor_id) : null;
  const phase = bout && result ? scoringPhase(bout.status, result, pending) : null;

  return {
    matchup,
    error: matchup ? queueError : loadError,
    phase,
    tally: result,
    starting: pending.some((action) => action.kind === "start"),
    startingOvertime: pending.some((action) => action.kind === "overtime"),
    saving: pending.length > 0,
    // TODO: restore the referee gate once the fallback scorer is removed.
    // canScore: refereeId !== null,
    // canUndo: refereeId !== null && !locked && touches.length > 0,
    canUndo:
      phase !== null && canUndo(phase, touches.length - preOvertimeCount(scores, bout?.overtime_started_at ?? null)),
    history: historyRows(history, pending),
    cardsOf: (competitorId: string) => cardsOf(touches, competitorId),
    submit,
  };
}
