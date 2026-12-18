import type { HistoryEntryKind, ScoringHistoryEntry } from "@/features/scoring/types/scoring";

export const HISTORY_KIND_LABELS: Record<HistoryEntryKind, string> = {
  touch: "Touch",
  double: "Double touch",
  yellow: "Yellow card",
  red: "Red card",
  yellow_red: "Yellow card (red)",
  overtime: "Overtime, advantage",
};

// Who scored a touch, who got a card, or who has advantage in overtime. A red card's
// point goes to the opponent, so the carded fencer comes first; a double touch is
// about both fencers, so neither.
export function entryFencerId({
  kind,
  competitor_id,
  carded_competitor_id,
}: Pick<ScoringHistoryEntry, "kind" | "competitor_id" | "carded_competitor_id">) {
  return kind === "double" ? null : (carded_competitor_id ?? competitor_id);
}
