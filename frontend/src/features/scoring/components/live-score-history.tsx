"use client";

import { LastUpdated } from "@/components/primitives/last-updated";
import { ListError } from "@/components/primitives/list-error";
import { useLiveQuery } from "@/hooks/use-live-query";
import { BoutStatus } from "@/types/bout";

import { toHistoryRows } from "@/lib/scoring/history-rows";
import { fetchScoreHistory } from "@/services/scoring/fetch-score-history";

import { ScoreHistory } from "./score-history";
import { ScoreHistorySkeleton } from "./score-history-skeleton";

interface LiveScoreHistoryProps {
  boutId: string;
  status: BoutStatus;
  nameOf: (competitorId: string) => string;
}

export function LiveScoreHistory({ boutId, status, nameOf }: LiveScoreHistoryProps) {
  const isActive = status === "active";
  // The status is in the key so a bout ending loads the final audit once more.
  const { value, error, updatedAt, failing, retry } = useLiveQuery(
    `${boutId}:${status}`,
    (signal) => fetchScoreHistory(boutId, signal),
    { enabled: status !== "upcoming", poll: isActive, keepPrevious: true },
  );

  if (status === "upcoming") {
    return <ScoreHistory rows={[]} nameOf={nameOf} />;
  }
  if (error !== null) {
    return <ListError error={error} retry={retry} />;
  }
  if (value === null) {
    return <ScoreHistorySkeleton />;
  }
  const meta = isActive ? <LastUpdated updatedAt={updatedAt} failing={failing} /> : undefined;
  return <ScoreHistory rows={toHistoryRows(value)} nameOf={nameOf} meta={meta} />;
}
