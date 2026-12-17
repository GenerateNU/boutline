import { Suspense } from "react";

import { readStringParam } from "@/lib/search-params";

import { PoolListSection } from "@/features/pool/components/pool-list-section";
import { PoolStageResultsSection } from "@/features/pool-stage/components/pool-stage-results-section";
import { PoolStageResultsSkeleton } from "@/features/pool-stage/components/pool-stage-results-skeleton";
import { PoolingSearchProvider } from "@/features/pool/components/pooling-search-provider";
import { PoolingViewTabs } from "@/features/pool/components/pooling-view-tabs";
import { PoolsSkeleton } from "@/features/pool/components/pools-skeleton";
import { poolingView } from "@/features/pool/lib/pooling-view";

interface PoolingTabProps
  extends PageProps<"/tournaments/[tournamentId]/events/[eventId]/pooling"> {}

export default async function PoolingTab({ params, searchParams }: PoolingTabProps) {
  const [{ tournamentId, eventId }, query] = await Promise.all([params, searchParams]);
  const view = poolingView(readStringParam(query, "view"));

  return (
    <PoolingSearchProvider eventId={eventId}>
      <div className="flex flex-col gap-6 font-manrope">
        <PoolingViewTabs />
        {/* Keyed by view, since a search-param change alone doesn't show loading.tsx again. */}
        {view === "results" ? (
          <Suspense key={view} fallback={<PoolStageResultsSkeleton />}>
            <PoolStageResultsSection eventId={eventId} />
          </Suspense>
        ) : (
          <Suspense key={view} fallback={<PoolsSkeleton />}>
            <PoolListSection tournamentId={tournamentId} eventId={eventId} />
          </Suspense>
        )}
      </div>
    </PoolingSearchProvider>
  );
}
