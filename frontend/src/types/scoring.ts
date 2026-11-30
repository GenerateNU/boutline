// yellow_red is a yellow given to a fencer who already had a card; it counts as a red.
export type ScoringKind = "touch" | "yellow" | "red" | "yellow_red";

// What a referee can give; the server turns a yellow into yellow_red when it counts as red.
export type CardKind = "yellow" | "red";

export type RecordedCard = Exclude<ScoringKind, "touch">;

// A row's points always go to competitor_id: a yellow card is worth 0 to the carded
// fencer, a red card 1 to their opponent. carded_competitor_id names who got the card.
export interface Scoring {
  id: number;
  kind: ScoringKind;
  competitor_id: string;
  carded_competitor_id: string | null;
  points: number;
  created_at: string;
}

export interface ScoringHistoryEntry {
  id: number;
  kind: ScoringKind;
  competitor_id: string;
  carded_competitor_id: string | null;
  points: number;
  created_at: string;
  // Set when the row was undone; it stays listed but no longer counts.
  revoked_at: string | null;
  competitor_1_score: number;
  competitor_2_score: number;
}

export interface ScoringHistoryResponse {
  data: ScoringHistoryEntry[];
}
