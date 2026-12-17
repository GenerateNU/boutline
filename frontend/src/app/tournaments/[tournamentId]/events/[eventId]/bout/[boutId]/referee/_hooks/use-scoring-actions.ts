import { useRef, useState, RefObject } from "react";

import { Bout } from "@/features/bout/types/bout";
import { Scoring } from "@/features/scoring/types/scoring";
import { errorMessage } from "@/lib/error-message";

import {
  claimBout,
  createCard,
  createDoubleTouch,
  createScoring,
  endBout,
  listScoring,
  revokeScoring,
  startBout,
  startOvertime,
} from "@/app/tournaments/[tournamentId]/events/[eventId]/bout/[boutId]/referee/_services/scoring-api";
import { getBout } from "@/features/bout/services/get-bout";
import { Matchup } from "@/app/tournaments/[tournamentId]/events/[eventId]/bout/[boutId]/referee/_types/matchup";
import { ScoringAction } from "../_types/scoring-state";
import { byRecordedOrder } from "../tally-helper";

// TODO: remove this bypass once bouts always have a referee (or scoring uses the
// logged-in user). It is the seeded Alex Morgan user, so it only works on a seeded database.
const FALLBACK_SCORER_ID = "a0000000-0000-4000-8000-000000000001";

interface ScoringActionsOptions {
  boutId: string;
  matchup: Matchup | null;
  // The saved scores, held in a ref so an action reads the latest list rather than the
  // one from the render that started it.
  confirmed: RefObject<Scoring[]>;
  setConfirmed: (next: Scoring[]) => void;
  setBout: (bout: Bout) => void;
  refreshHistory: () => Promise<void>;
}

// Sends the referee's actions to the server one at a time, and recovers when one fails. A tap while an action is saving is ignored.
export function useScoringActions({
  boutId,
  matchup,
  confirmed,
  setConfirmed,
  setBout,
  refreshHistory,
}: ScoringActionsOptions) {
  // The action being saved, if any. Kept as a list so the optimistic score and the
  // history's "Saving…" row read it the same way whatever the length.
  const [pending, setPending] = useState<ScoringAction[]>([]);
  const [error, setError] = useState<string | null>(null);
  // State only updates on the next render, too late to stop a second tap in the same
  // tick, so a ref decides whether an action is already running.
  const busy = useRef(false);

  // TODO: restore the referee gate once the fallback scorer is removed.
  // const refereeId = matchup?.bout.referee_id ?? null;
  const scorerId = matchup?.bout.referee_id ?? FALLBACK_SCORER_ID;

  // Entry point for the screen. The optimistic score shows the action from `pending`
  // until the server answers.
  function submit(action: ScoringAction) {
    // TODO: restore the referee gate once the fallback scorer is removed.
    // if (!refereeId) return;
    if (busy.current) {
      return;
    }
    busy.current = true;
    setError(null);
    setPending([action]);
    sendAndRecover(action);
  }

  async function sendAndRecover(action: ScoringAction) {
    try {
      await send(action);
    } catch (caught) {
      setPending([]);
      await recoverFrom(caught);
    } finally {
      busy.current = false;
      setPending([]);
    }
  }

  // Runs the action against the server. A thrown error fails it into recovery.
  async function send(action: ScoringAction) {
    switch (action.kind) {
      case "start":
        if (!matchup?.bout.referee_id) {
          await claimBout(boutId);
        }
        setBout(await startBout(boutId));
        return;
      case "end":
        setBout(await endBout(boutId));
        return;
      case "overtime":
        setBout(await startOvertime(boutId));
        return refreshHistoryQuietly();
      case "touch":
        return saveScores(createScoring(boutId, action.competitorId, scorerId));
      case "double":
        return saveScores(createDoubleTouch(boutId, scorerId));
      case "card":
        return saveScores(createCard(boutId, action.card, action.competitorId, scorerId));
      case "undo":
        return undoLastTouch();
    }
  }

  // The action stays pending until this returns, and the optimistic score already counts
  // it, so its rows join the saved scores last. Adding them before the history refresh
  // would count them twice until the refresh finished.
  async function saveScores(request: Promise<Scoring | Scoring[]>) {
    const created = await request;
    await refreshHistoryQuietly();
    setConfirmed(byRecordedOrder(confirmed.current.concat(created)));
  }

  // Revokes the latest saved touch, card or double touch. Only one action runs at a time,
  // so that is the one the referee saw last when they tapped undo. Like saveScores, it
  // updates the saved scores last, so the pending undo isn't applied twice.
  async function undoLastTouch() {
    const latest = confirmed.current.at(-1);
    if (!latest) {
      return;
    }
    await revokeScoring(latest.id, scorerId);
    await refreshHistoryQuietly();
    // The server revokes both rows of a double touch together.
    setConfirmed(
      confirmed.current.filter(
        (score) => score.id !== latest.id && (latest.pair_id === null || score.pair_id !== latest.pair_id),
      ),
    );
  }

  async function refreshHistoryQuietly() {
    try {
      await refreshHistory();
    } catch {
      // A failed history fetch must not fail a touch that is already saved.
    }
  }

  // Shows the error and replaces the optimistic score with what the server has. Taps
  // stay ignored until the reload finishes.
  async function recoverFrom(caught: unknown) {
    setError(errorMessage(caught));
    await reloadFromServer();
  }

  // Each part reloads independently, so one failing doesn't leave the others stale.
  // Reloading the bout also covers a start or end that succeeded but whose response was lost.
  async function reloadFromServer() {
    async function reloadBout() {
      setBout(await getBout(boutId));
    }
    async function reloadScores() {
      setConfirmed(byRecordedOrder(await listScoring(boutId)));
    }
    await Promise.allSettled([reloadBout(), reloadScores(), refreshHistory()]);
  }

  return { pending, error, submit };
}
