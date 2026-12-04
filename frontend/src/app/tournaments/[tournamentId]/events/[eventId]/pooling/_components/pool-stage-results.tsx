"use client";

import { useState } from "react";

import { loadingDraft } from "@/lib/hooks/use-loading-draft";

import { filterPoolStageResults, NO_POOL_STAGE_RESULT_FILTERS } from "../_services/filter-pool-stage-results";
import type { PoolStageResult } from "../_types/pool-stage-result";
import { poolStageResultDraftKeys } from "../pool-draft-helpers";

import { PoolStageResultsControls } from "./pool-stage-results-controls";
import { PoolStageResultsTable } from "./pool-stage-results-table";
import { usePoolingSearch } from "./pooling-search-provider";

interface PoolStageResultsProps {
  results: PoolStageResult[];
  eventId: string;
  // Drawn between the controls and the table, for the admin dashboard's Confirm Pool Results.
  actions?: React.ReactNode;
}

export function PoolStageResults({ results, eventId, actions }: PoolStageResultsProps) {
  const keys = poolStageResultDraftKeys(eventId);
  const [search, setSearch] = usePoolingSearch(eventId);
  const [filters, setFilters] = useState(() => loadingDraft(keys.filters, NO_POOL_STAGE_RESULT_FILTERS));
  const matches = filterPoolStageResults(results, search, filters);

  return (
    <div className="flex max-w-[calc(var(--container-mobile)-2rem)] flex-col gap-4">
      <PoolStageResultsControls
        results={results}
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFiltersChange={setFilters}
      />
      {actions}
      {matches.length > 0 ? (
        <PoolStageResultsTable results={matches} />
      ) : (
        <p className="text-sm text-neutral-secondary">
          {results.length > 0 ? "No fencers match your search or filters." : "No pool results yet."}
        </p>
      )}
    </div>
  );
}
