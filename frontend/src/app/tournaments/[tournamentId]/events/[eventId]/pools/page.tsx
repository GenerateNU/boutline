import { Suspense } from "react";

import { readStringParam } from "@/lib/search-params";

import { PoolListSection } from "./_components/pool-list-section";
import { PoolStageResultsSection } from "./_components/pool-stage-results-section";
import { PoolStageResultsSkeleton } from "./_components/pool-stage-results-skeleton";
import { PoolsSearchProvider } from "./_components/pools-search-provider";
import { PoolsViewTabs } from "./_components/pools-view-tabs";
import { PoolsSkeleton } from "./_components/pools-skeleton";
import { poolsView } from "./_services/pools-view";

interface PoolsTabProps
  extends PageProps<"/tournaments/[tournamentId]/events/[eventId]/pools"> {}

export default async function PoolsTab({ params, searchParams }: PoolsTabProps) {
  const [{ tournamentId, eventId }, query] = await Promise.all([params, searchParams]);
  const view = poolsView(readStringParam(query, "view"));

  return (
    <PoolsSearchProvider eventId={eventId}>
      <div className="flex flex-col gap-6 font-manrope">
        <PoolsViewTabs />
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
    </PoolsSearchProvider>
  );
}
