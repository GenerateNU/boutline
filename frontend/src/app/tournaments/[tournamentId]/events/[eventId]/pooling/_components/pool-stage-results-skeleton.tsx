"use client";

import { useParams } from "next/navigation";

import { Skeleton } from "@/components/primitives/skeleton";
import { useLoadingDraft } from "@/lib/hooks/use-loading-draft";
import { useSessionStorage } from "@/lib/hooks/use-session-storage";

import { NO_POOL_STAGE_RESULT_FILTERS } from "../_services/filter-pool-stage-results";
import { poolingSearchKey, poolStageResultDraftKeys } from "../pool-draft-helpers";

import { PoolStageResultsControls } from "./pool-stage-results-controls";

const ROWS = Array.from({ length: 8 }, (_, index) => index);

// The search and filters work before the results arrive, and carry over once they do.
export function PoolStageResultsSkeleton() {
  const { eventId } = useParams<{ eventId: string }>();
  const keys = poolStageResultDraftKeys(eventId);
  const [search, setSearch] = useSessionStorage(poolingSearchKey(eventId), "");
  const [filters, setFilters] = useLoadingDraft(keys.filters, NO_POOL_STAGE_RESULT_FILTERS);

  return (
    <div className="flex max-w-[calc(var(--container-mobile)-2rem)] flex-col gap-4">
      <span role="status" className="sr-only">
        Loading pool results
      </span>
      <PoolStageResultsControls
        results={[]}
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFiltersChange={setFilters}
      />
      <div aria-hidden className="overflow-hidden rounded-[12px] border border-outline bg-card">
        <div className="flex gap-4 bg-blue-lightest px-3 py-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-20" />
        </div>
        <ul className="divide-y divide-outline border-t border-outline">
          {ROWS.map((index) => (
            <li key={index} className="flex items-center gap-3 px-2 py-3">
              <Skeleton className="h-4 w-4 shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Skeleton className="h-4 w-32 max-w-full" />
                <Skeleton className="h-3 w-24 max-w-full" />
              </div>
              <Skeleton className="size-3 shrink-0 rounded-full" />
              <Skeleton className="h-4 w-20 shrink-0" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
