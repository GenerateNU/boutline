import { Bout, BoutStatus } from "@/types/bout";
import { CardKind, RecordedCard, Scoring, ScoringHistoryEntry } from "@/types/scoring";

import { HistoryRow } from "./_types/history-row";
import { ScoringAction, ScoringPhase } from "./_types/scoring-state";
import { Tally, Touch } from "./_types/tally";

export function tally(
  touches: Touch[],
  competitorIds: [string, string],
  pointsToWin: number,
  advantageId: string | null,
): Tally {
  const scores: [number, number] = [0, 0];
  for (const touch of touches) {
    const side = competitorIds.indexOf(touch.competitor_id);
    if (side !== -1) {
      scores[side] += touch.points;
    }
  }

  const winner = scores.findIndex((score) => score >= pointsToWin);
  const leaderId = scores[0] === scores[1] ? null : competitorIds[scores[0] > scores[1] ? 0 : 1];
  // In overtime the first touch or red card decides, whatever the target score.
  const winnerId = winner !== -1 ? competitorIds[winner] : advantageId ? leaderId : null;

  return { scores, winnerId, leaderId, advantageId };
}

// Matches the backend's history order: oldest first by created_at, id breaking ties.
export function byRecordedOrder(scores: Scoring[]) {
  return [...scores].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id - b.id);
}

export function competitorIdsOf(bout: Bout): [string, string] {
  return [bout.competitor_1_id, bout.competitor_2_id];
}

// Mirrors the server: a red card's touch goes to the carded fencer's opponent, and a
// yellow for a fencer who already has a card counts as a red.
export function cardTouch(
  card: CardKind,
  cardedId: string,
  competitorIds: [string, string],
  priorCard: boolean,
): Touch {
  const opponentId = cardedId === competitorIds[0] ? competitorIds[1] : competitorIds[0];
  if (card === "yellow" && !priorCard) {
    return { kind: card, competitor_id: cardedId, carded_competitor_id: cardedId, points: 0 };
  }
  const kind = card === "yellow" ? "yellow_red" : card;
  return { kind, competitor_id: opponentId, carded_competitor_id: cardedId, points: 1 };
}

export function optimisticTouches(
  confirmed: Touch[],
  pending: ScoringAction[],
  competitorIds: [string, string],
): Touch[] {
  const touches = [...confirmed];
  for (const action of pending) {
    if (action.kind === "undo") {
      const wasDouble = touches.at(-1)?.kind === "double";
      touches.pop();
      if (wasDouble) {
        touches.pop();
      }
    }
    if (action.kind === "double") {
      for (const competitorId of competitorIds) {
        touches.push({ kind: "double", competitor_id: competitorId, carded_competitor_id: null, points: 1 });
      }
    }
    if (action.kind === "touch") {
      touches.push({ kind: "touch", competitor_id: action.competitorId, carded_competitor_id: null, points: 1 });
    }
    if (action.kind === "card") {
      const priorCard = cardsOf(touches, action.competitorId).length > 0;
      touches.push(cardTouch(action.card, action.competitorId, competitorIds, priorCard));
    }
  }
  return touches;
}

export function cardsOf(touches: Touch[], competitorId: string): RecordedCard[] {
  return touches.flatMap(({ kind, carded_competitor_id }) =>
    kind !== "touch" && kind !== "double" && carded_competitor_id === competitorId ? [kind] : [],
  );
}

export function historyRows(entries: ScoringHistoryEntry[], pending: ScoringAction[]): HistoryRow[] {
  const saving = pending
    .flatMap((action): Pick<HistoryRow, "kind" | "fencerId">[] =>
      action.kind === "double"
        ? [{ kind: "double", fencerId: null }]
        : action.kind === "touch" || action.kind === "card"
          ? [{ kind: action.kind === "card" ? action.card : action.kind, fencerId: action.competitorId }]
          : [],
    )
    .map(({ kind, fencerId }, index): HistoryRow => ({
      key: `saving-${index}`,
      kind,
      fencerId,
      recordedAt: null,
      scores: null,
      revoked: false,
    }))
    .reverse();
  const saved = entries.map((entry): HistoryRow => ({
    key: String(entry.id),
    kind: entry.kind,
    fencerId: entry.kind === "double" ? null : (entry.carded_competitor_id ?? entry.competitor_id),
    recordedAt: entry.created_at,
    scores: [entry.competitor_1_score, entry.competitor_2_score],
    revoked: entry.revoked_at !== null,
  }));
  return [...saving, ...saved];
}

export function scoringPhase(
  status: BoutStatus,
  { winnerId, leaderId, advantageId }: Tally,
  pending: ScoringAction[],
): ScoringPhase {
  const isEnding = pending.some((action) => action.kind === "end");
  const isOver = status === "ended" || isEnding;
  const isUpcoming = status === "upcoming";
  if (isOver) {
    return { kind: "over", winnerId: winnerId ?? leaderId ?? advantageId };
  }
  if (isUpcoming) {
    return { kind: "not-started" };
  }
  if (winnerId) {
    return { kind: "decided", winnerId };
  }
  return { kind: "scoring" };
}

// Touches from before overtime are locked by the server, so they can't be undone.
export function preOvertimeCount(scores: Scoring[], overtimeStartedAt: string | null) {
  if (!overtimeStartedAt) {
    return 0;
  }
  return scores.filter((score) => Date.parse(score.created_at) <= Date.parse(overtimeStartedAt)).length;
}

export function canUndo(phase: ScoringPhase, undoableCount: number) {
  const isUndoablePhase = phase.kind === "scoring" || phase.kind === "decided";
  return isUndoablePhase && undoableCount > 0;
}

export function winnerFirst(
  scores: [number, number],
  competitorIds: [string, string],
  winnerId: string,
): [number, number] {
  return winnerId === competitorIds[0] ? scores : [scores[1], scores[0]];
}
