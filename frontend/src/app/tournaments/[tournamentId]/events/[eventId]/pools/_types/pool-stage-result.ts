import type { ListResponse } from "@/types/list-response";

import type { PoolStanding } from "@/features/pool/types/pool-board";

export type PoolStageResultStatus = "pending" | "advanced" | "eliminated";

// One fencer as GET /api/v1/events/{id}/pool-stage-results returns them, in stage ranking order.
export interface PoolStageResult extends PoolStanding {
  competitor_id: string;
  first_name: string;
  last_name: string;
  club: string | null;
  pool_number: number;
  status: PoolStageResultStatus;
}

// What the stage holds overall, whatever the query or page; the legend and filter choices come from it.
export interface PoolStageResultOptions {
  statuses: PoolStageResultStatus[];
  pool_numbers: number[];
}

export interface PoolStageResultList extends ListResponse<PoolStageResult> {
  options: PoolStageResultOptions;
}

export interface PoolStageResultFilters {
  status: PoolStageResultStatus | null;
  poolNumber: number | null;
}
