import type { LifecycleStatus } from "@/types/lifecycle-status";

export type BoutStatus = LifecycleStatus;

// A referee's one-time choice: the clock on the referee screen, time kept elsewhere, or
// entering the final score of a bout fenced off the app.
export type RefereeMode = "timed" | "untimed" | "result";

export interface Bout {
  id: string;
  referee_id: string | null;
  pool_id: string | null;
  direct_elimination_id: string | null;
  competitor_1_id: string;
  competitor_2_id: string;
  points_to_win: number;
  time_limit_seconds: number | null;
  clock_elapsed_ms: number;
  referee_mode: RefereeMode | null;
  status: BoutStatus;
  overtime_started_at: string | null;
  // The fencer with priority in overtime; null until overtime starts.
  advantage_competitor_id: string | null;
}
