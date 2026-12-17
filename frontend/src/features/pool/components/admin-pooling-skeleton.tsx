"use client";

import { useSearchParams } from "next/navigation";

import { PoolStageResultsSkeleton } from "@/features/pool-stage/components/pool-stage-results-skeleton";
import { PoolingViewTabs } from "@/features/pool/components/pooling-view-tabs";
import { poolingView } from "@/features/pool/lib/pooling-view";

import { AdminPoolsSkeleton } from "./admin-pools-skeleton";

// Reads the view on the client, since loading.tsx gets no search params.
export function AdminPoolingSkeleton() {
  const view = poolingView(useSearchParams().get("view"));

  return (
    <div className="flex flex-col gap-6">
      <PoolingViewTabs />
      {view === "results" ? <PoolStageResultsSkeleton /> : <AdminPoolsSkeleton />}
    </div>
  );
}
