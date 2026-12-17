import { CardKind } from "@/features/scoring/types/scoring";

export type ScoringAction =
  | { kind: "start" }
  | { kind: "touch"; competitorId: string }
  | { kind: "double" }
  // competitorId is the carded fencer.
  | { kind: "card"; card: CardKind; competitorId: string }
  | { kind: "overtime" }
  | { kind: "undo" }
  | { kind: "end" };

export type ScoringPhase =
  | { kind: "not-started" }
  | { kind: "scoring" }
  // A side reached the winning score; the referee ends the bout or undoes.
  | { kind: "decided"; winnerId: string }
  | { kind: "over"; winnerId: string | null };
