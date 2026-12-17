import { ListResponse } from "@/types/list-response";

import type { LifecycleStatus } from "@/types/lifecycle-status";

export type PoolStageStatus = LifecycleStatus;

export interface PoolStage {
  id: string;
  event_id: string;
  max_competitor_per_pool: number;
  status: PoolStageStatus;
  start_time: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export type PoolStageListResult = ListResponse<PoolStage>;
