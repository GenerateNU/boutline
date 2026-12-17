import type { TournamentStatus, TournamentRole } from "@/features/tournament/types/tournament";
import { Status } from "@/types/status";

export const SANCTIONING_AUTHORITY_OPTIONS = [
  { value: "asa", label: "ASA - American Samoa National Fencing Federation" },
  { value: "usfa", label: "USFA - United States Fencing Association" },
  { value: "usacfc", label: "USACFC - United States Association of Collegiate Fencing Clubs" },
  { value: "ncaa", label: "NCAA - National Collegiate Athletic Association" },
  { value: "njsiaa", label: "NJSIAA - New Jersey State Interscholastic Athletic Association" },
];

// A desktop grid shows about 28 cards a screen, so a page of 36 fills it in one
// request. The server can't see the screen, so phones get 36 too.
export const PAGE_SIZE = 36;

export const RADIUS_STEP_MI = 10;

export const DEBOUNCE_MS = 300;

export const SUGGESTION_LIMIT = 5;

export const BASE_PATH = "/admin/tournaments";

export const TABS: (TournamentStatus | undefined)[] = [undefined, "ended", "active", "pending"];

export const STATUS_ORDER: TournamentStatus[] = ["ended", "active", "pending"];

export const CLUB_RESULT_LIMIT = 10;

export const STATUS_LABELS: Record<TournamentStatus, string> = {
  pending: "Upcoming",
  active: "In Progress",
  ended: "Completed",
};

export const BADGE_STATUS: Record<TournamentStatus, Status> = {
  pending: "upcoming",
  active: "in-progress",
  ended: "completed",
};

// Organizers see a pending tournament as Scheduled; the public screens call it Upcoming.
export const ADMIN_STATUS_LABELS: Record<TournamentStatus, string> = {
  ...STATUS_LABELS,
  pending: "Scheduled",
};

export const ADMIN_BADGE_STATUS: Record<TournamentStatus, Status> = {
  ...BADGE_STATUS,
  pending: "scheduled",
};

export const VISIBLE_DAYS = 5;

// A wide strip shows a full week from lg, Tailwind's laptop breakpoint.
export const WIDE_VISIBLE_DAYS = 7;

export const LAPTOP_QUERY = "(min-width: 64rem)";

export const ROLE_LABELS: Record<TournamentRole, string> = {
  admin: "Admin",
  referee: "Referee",
};
