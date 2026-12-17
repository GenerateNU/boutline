"use client";

import { useSearchParams } from "next/navigation";

import { poolingView } from "@/features/pool/lib/pooling-view";

import { PoolStageResultsSkeleton } from "@/features/pool-stage/components/pool-stage-results-skeleton";
import { PoolingViewTabs } from "@/features/pool/components/pooling-view-tabs";
import { PoolsSkeleton } from "./pools-skeleton";

// Drawn by both the Pools tab's loading.tsx and the event shell's, so neither jumps when the other resolves.
export function PoolingTabSkeleton() {
  const view = poolingView(useSearchParams().get("view"));

  return (
    <div className="flex flex-col gap-6 font-manrope">
      <PoolingViewTabs />
      {view === "results" ? <PoolStageResultsSkeleton /> : <PoolsSkeleton />}
    </div>
  );
}
