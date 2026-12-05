"use client";

import { useSearchParams } from "next/navigation";

import { poolsView } from "../_services/pools-view";

import { PoolStageResultsSkeleton } from "./pool-stage-results-skeleton";
import { PoolsViewTabs } from "./pools-view-tabs";
import { PoolsSkeleton } from "./pools-skeleton";

// Drawn by both the Pools tab's loading.tsx and the event shell's, so neither jumps when the other resolves.
export function PoolsTabSkeleton() {
  const view = poolsView(useSearchParams().get("view"));

  return (
    <div className="flex flex-col gap-6 font-manrope">
      <PoolsViewTabs />
      {view === "results" ? <PoolStageResultsSkeleton /> : <PoolsSkeleton />}
    </div>
  );
}
