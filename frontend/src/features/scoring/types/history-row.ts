import { HistoryEntryKind } from "@/features/scoring/types/scoring";

export interface HistoryRow {
  key: string;
  kind: HistoryEntryKind;
  // Who scored a touch, who got a card, or who has advantage in overtime; null for a double touch.
  fencerId: string | null;
  recordedAt: string | null;
  // Null while the row is still saving.
  scores: [number, number] | null;
  revoked: boolean;
}
