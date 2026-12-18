import type { RefereeStatus } from "@/features/referee/types/referee";

// In filter order, with the labels the filter and its chips show.
export const REFEREE_STATUS_OPTIONS: { value: RefereeStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "scheduled", label: "Scheduled" },
  { value: "occupied", label: "Occupied" },
];
