import { useCallback, useRef, useState } from "react";

import { ScoringHistoryEntry } from "@/features/scoring/types/scoring";

import { fetchScoreHistory } from "@/features/scoring/services/fetch-score-history";

export function useScoreHistory(boutId: string) {
  const [history, setHistory] = useState<ScoringHistoryEntry[]>([]);
  // Responses can resolve out of order (StrictMode double effects, a changed bout),
  // so only the most recently requested one may be applied.
  const latest = useRef(0);

  const refreshHistory = useCallback(async () => {
    const ticket = ++latest.current;
    const entries = await fetchScoreHistory(boutId);
    if (ticket === latest.current) {
      setHistory(entries);
    }
  }, [boutId]);

  return { history, refreshHistory };
}
