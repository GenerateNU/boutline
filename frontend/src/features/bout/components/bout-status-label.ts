import { BoutStatus } from "@/features/bout/types/bout";

export const BOUT_STATUS_LABELS: Record<BoutStatus, string> = {
  ended: "Final",
  active: "In Progress",
  upcoming: "Upcoming",
};
