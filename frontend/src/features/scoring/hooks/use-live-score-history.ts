import { BoutStatus } from "@/features/bout/types/bout";
import { useLiveQuery } from "@/hooks/use-live-query";

import { fetchScoreHistory } from "../services/fetch-score-history";

export function useLiveScoreHistory(boutId: string, status: BoutStatus) {
  const isActive = status === "active";
  // The status is in the key so a bout ending loads the final audit once more.
  const { value, error, updatedAt, failing, retry } = useLiveQuery(
    `${boutId}:${status}`,
    (signal) => fetchScoreHistory(boutId, signal),
    { enabled: status !== "upcoming", poll: isActive, keepPrevious: true },
  );
  return { isActive, value, error, updatedAt, failing, retry };
}
