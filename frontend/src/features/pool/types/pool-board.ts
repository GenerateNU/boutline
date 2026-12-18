import { BoutStatus } from "@/features/bout/types/bout";

import type { LifecycleStatus } from "@/types/lifecycle-status";
import type { ListResponse } from "@/types/list-response";

export type PoolStatus = LifecycleStatus;

export interface PoolStanding {
  place: number;
  victories: number;
  matches: number;
  victory_ratio: number;
  touches_scored: number;
  touches_received: number;
  indicator: number;
}

export interface PoolFencer {
  competitor_id: string;
  position: number;
  first_name: string;
  last_name: string;
  team: string;
  standing: PoolStanding;
}

export interface PoolBout {
  id: string;
  slot: number;
  status: BoutStatus;
  competitor_1_id: string;
  competitor_2_id: string;
  competitor_1_score: number;
  competitor_2_score: number;
  winner_id: string | null;
  location: string | null;
  start_time: string | null;
}

// One pool as GET /api/v1/pool-sheets returns it.
export interface PoolBoard {
  id: string;
  event_id: string;
  pool_stage_id: string;
  number: number;
  strip: string | null; // "Strip 3"
  status: PoolStatus;
  start_time: string | null;
  started_at: string | null;
  completed_at: string | null;
  fencers: PoolFencer[];
  bouts: PoolBout[];
}

export interface PoolSheetOptions {
  pool_numbers: number[];
  fencers: string[];
  clubs: string[];
}

export interface PoolBoardList extends ListResponse<PoolBoard> {
  options: PoolSheetOptions;
}
