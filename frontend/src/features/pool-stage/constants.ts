import type { PoolStageResultStatus } from "@/features/pool-stage/types/pool-stage-result";

// In legend order.
export const POOL_STAGE_RESULT_STATUSES: Record<PoolStageResultStatus, { label: string; dotClass: string }> = {
  advanced: { label: "Advanced", dotClass: "bg-accent-green" },
  eliminated: { label: "Eliminated", dotClass: "bg-amber" },
  pending: { label: "Pending", dotClass: "bg-neutral-muted" },
};

export const SEARCH_DELAY_MS = 300;

export const STAT_COLUMNS = ["Status", "V", "V/M", "TS"];
