import { ScoringKind } from "@/types/scoring";

export const KIND_LABELS: Record<ScoringKind, string> = {
  touch: "Touch",
  yellow: "Yellow card",
  red: "Red card",
  yellow_red: "Yellow card (red)",
};
