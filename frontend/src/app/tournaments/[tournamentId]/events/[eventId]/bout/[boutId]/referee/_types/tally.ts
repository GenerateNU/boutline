import { Scoring } from "@/types/scoring";

// A touch or a card: anything that's undone the same way and may change the score.
export type Touch = Pick<Scoring, "kind" | "competitor_id" | "carded_competitor_id" | "points">;

export interface Tally {
  scores: [number, number];
  winnerId: string | null;
  onMatchPoint: string[];
}
