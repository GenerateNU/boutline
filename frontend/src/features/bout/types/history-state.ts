import type { ScoringHistoryEntry } from "@/features/scoring/types/scoring";

export type HistoryState =
  | { status: "loading" }
  | { status: "failed"; message: string }
  | { status: "loaded"; entries: ScoringHistoryEntry[] };
