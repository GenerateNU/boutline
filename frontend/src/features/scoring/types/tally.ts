import { Scoring } from "@/features/scoring/types/scoring";

// A touch or a card: anything that's undone the same way and may change the score.
export type Touch = Pick<Scoring, "kind" | "competitor_id" | "carded_competitor_id" | "points">;

export interface Tally {
  scores: [number, number];
  // Reached the winning score, or took the lead in overtime.
  winnerId: string | null;
  // Ahead on the score; null while tied. Wins a bout ended at time.
  leaderId: string | null;
  // The fencer with priority once overtime has started.
  advantageId: string | null;
}
