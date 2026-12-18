import { cn } from "cn";

import type { PoolStageResultStatus } from "@/features/pool-stage/types/pool-stage-result";
import { POOL_STAGE_RESULT_STATUSES } from "@/features/pool-stage/constants";

export function PoolStageResultDot({ status }: { status: PoolStageResultStatus }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-3 shrink-0 rounded-full", POOL_STAGE_RESULT_STATUSES[status].dotClass)}
    />
  );
}
