import { entryFencerId } from "@/lib/scoring/scoring-history";
import { ScoringHistoryEntry } from "@/types/scoring";

import { HistoryRow } from "@/types/history-row";

export function toHistoryRows(entries: ScoringHistoryEntry[]): HistoryRow[] {
  return entries.map((entry) => ({
    key: String(entry.id),
    kind: entry.kind,
    fencerId: entryFencerId(entry),
    recordedAt: entry.created_at,
    scores: [entry.competitor_1_score, entry.competitor_2_score],
    revoked: entry.revoked_at !== null,
  }));
}
