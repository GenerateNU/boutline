import { BoutStatus } from "@/types/bout";

export const BOUT_STATUS_LABELS: Record<BoutStatus, string> = {
  ended: "Final",
  active: "In Progress",
  upcoming: "Upcoming",
};
