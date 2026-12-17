import { useEffect, useState } from "react";

import { errorMessage } from "@/lib/error-message";

import { fetchScoreHistory } from "@/features/scoring/services/fetch-score-history";
import { HistoryState } from "@/features/bout/types/history-state";

export function useBoutAuditLog(boutId: string) {
  const [history, setHistory] = useState<HistoryState>({ status: "loading" });

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const entries = await fetchScoreHistory(boutId);
        if (!ignore) {
          setHistory({ status: "loaded", entries });
        }
      } catch (err) {
        if (!ignore) {
          setHistory({ status: "failed", message: errorMessage(err) });
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [boutId]);

  return history;
}
