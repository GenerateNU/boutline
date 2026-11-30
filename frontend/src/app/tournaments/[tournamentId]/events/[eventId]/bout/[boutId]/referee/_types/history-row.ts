import { ScoringKind } from "@/types/scoring";

export interface HistoryRow {
  key: string;
  kind: ScoringKind;
  // Who scored a touch, or who got a card.
  fencerId: string;
  recordedAt: string | null;
  // Null while the row is still saving.
  scores: [number, number] | null;
  revoked: boolean;
}
