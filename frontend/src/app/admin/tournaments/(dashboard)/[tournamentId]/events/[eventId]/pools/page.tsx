import { Suspense } from "react";

import { Background } from "@/components/primitives/background";
import { PoolStageResultsSkeleton } from "@/features/pool-stage/components/pool-stage-results-skeleton";
import { PoolingViewTabs } from "@/features/pool/components/pooling-view-tabs";
import { poolingView } from "@/features/pool/lib/pooling-view";
import { readStringParam } from "@/lib/search-params";

import { AdminPoolResults } from "@/features/pool-stage/components/admin-pool-results";
import { AdminPools } from "@/features/pool/components/admin-pools";
import { AdminPoolsSkeleton } from "@/features/pool/components/admin-pools-skeleton";
import { ViewErrorBoundary } from "@/features/pool/components/view-error-boundary";

export default async function PoolingTab({
  params,
  searchParams,
}: PageProps<"/admin/tournaments/[tournamentId]/events/[eventId]/pools">) {
  const [{ tournamentId, eventId }, query] = await Promise.all([params, searchParams]);
  const view = poolingView(readStringParam(query, "view"));

  return (
    <div className="flex flex-col gap-6">
      <Background version={6} className="opacity-25" />
      <PoolingViewTabs />
      {/* Keyed by view: a search-param change alone neither shows loading.tsx again nor clears an error. */}
      {view === "results" ? (
        <ViewErrorBoundary key={view} label="Pool results">
          <Suspense fallback={<PoolStageResultsSkeleton />}>
            <AdminPoolResults tournamentId={tournamentId} eventId={eventId} />
          </Suspense>
        </ViewErrorBoundary>
      ) : (
        <ViewErrorBoundary key={view} label="Pools">
          <Suspense fallback={<AdminPoolsSkeleton />}>
            <AdminPools
              tournamentId={tournamentId}
              eventId={eventId}
              editRequested={readStringParam(query, "edit") === "1"}
            />
          </Suspense>
        </ViewErrorBoundary>
      )}
    </div>
  );
}
