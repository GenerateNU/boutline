"use client";

import { LastUpdated } from "@/components/primitives/last-updated";
import { ListError } from "@/components/primitives/list-error";
import { BoutStatus } from "@/features/bout/types/bout";

import { toHistoryRows } from "../lib/history-rows";
import { useLiveScoreHistory } from "../hooks/use-live-score-history";

import { ScoreHistory } from "./score-history";
import { ScoreHistorySkeleton } from "./score-history-skeleton";

interface LiveScoreHistoryProps {
  boutId: string;
  status: BoutStatus;
  nameOf: (competitorId: string) => string;
}

export function LiveScoreHistory({ boutId, status, nameOf }: LiveScoreHistoryProps) {
  const { isActive, value, error, updatedAt, failing, retry } = useLiveScoreHistory(boutId, status);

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
