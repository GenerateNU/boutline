import { useCallback, useEffect, useRef, useState } from "react";

import { Bout } from "@/types/bout";
import { Scoring } from "@/types/scoring";
import { errorMessage } from "@/utils/error-message";

import { getMatchup, listScoring } from "../_services/scoring-api";
import { Matchup } from "../_types/matchup";
import { byRecordedOrder } from "../tally-helper";

export function useMatchup(boutId: string, refreshHistory: () => Promise<void>) {
  const [matchup, setMatchup] = useState<Matchup | null>(null);
  const [scores, setScores] = useState<Scoring[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Queued tasks need the latest list synchronously and render needs state; the
  // React Compiler lint forbids reading refs during render, so both are kept.
  const confirmed = useRef<Scoring[]>([]);

  const setConfirmed = useCallback((next: Scoring[]) => {
    confirmed.current = next;
    setScores(next);
  }, []);

  const setBout = useCallback((bout: Bout) => {
    setMatchup((current) => current && { ...current, bout });
  }, []);

  // Clears the error and bumps the attempt so the load effect refetches.
  const retry = useCallback(() => {
    setLoadError(null);
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    // Drops stale attempts
    let ignore = false;

    // Best-effort: the scoreboard works without its history, so a failure here
    // must not block it or count as a load error.
    async function loadHistory() {
      try {
        await refreshHistory();
      } catch {
        // The history refreshes again after the next touch.
      }
    }

    async function load() {
      try {
        const [loadedMatchup, loadedScores] = await Promise.all([getMatchup(boutId), listScoring(boutId)]);
        if (ignore) {
          return;
        }
        setMatchup(loadedMatchup);
        setConfirmed(byRecordedOrder(loadedScores));
      } catch (caught) {
        if (!ignore) {
          setLoadError(errorMessage(caught));
        }
      }
    }

    loadHistory();
    load();
    return () => {
      ignore = true;
    };
  }, [boutId, setConfirmed, refreshHistory, attempt]);

  return { matchup, scores, confirmed, setConfirmed, setBout, loadError, retry };
}
