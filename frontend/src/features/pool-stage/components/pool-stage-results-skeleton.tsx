"use client";

import { useParams } from "next/navigation";

import { useLoadingDraft } from "@/hooks/use-loading-draft";

import { NO_POOL_STAGE_RESULT_FILTERS } from "@/features/pool-stage/lib/pool-stage-result-query";
import { poolStageResultDraftKeys } from "@/features/pool/lib/pool-draft-helpers";

import { PoolStageResultsControls } from "./pool-stage-results-controls";
import { PoolStageResultsTableSkeleton } from "./pool-stage-results-table-skeleton";
import { usePoolingSearchWhileLoading } from "@/features/pool/components/pooling-search-provider";

const NO_OPTIONS = { statuses: [], pool_numbers: [] };

// The search and filters work before the results arrive, and carry over once they do.
export function PoolStageResultsSkeleton() {
  const { eventId } = useParams<{ eventId: string }>();
  const keys = poolStageResultDraftKeys(eventId);
  const [search, setSearch] = usePoolingSearchWhileLoading(eventId);
  const [filters, setFilters] = useLoadingDraft(keys.filters, NO_POOL_STAGE_RESULT_FILTERS);

  return (
    <div className="flex flex-col gap-4">
      <span role="status" className="sr-only">
        Loading pool results
      </span>
      <PoolStageResultsControls
        options={NO_OPTIONS}
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFiltersChange={setFilters}
      />
      <PoolStageResultsTableSkeleton />
    </div>
  );
}
