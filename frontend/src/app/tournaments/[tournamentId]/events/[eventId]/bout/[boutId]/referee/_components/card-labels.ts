import { HistoryEntryKind } from "@/types/scoring";

export const KIND_LABELS: Record<HistoryEntryKind, string> = {
  touch: "Touch",
  double: "Double touch",
  yellow: "Yellow card",
  red: "Red card",
  yellow_red: "Yellow card (red)",
  overtime: "Overtime, advantage",
};
