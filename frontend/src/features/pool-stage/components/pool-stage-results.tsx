"use client";

import { useState } from "react";

import { LastUpdated } from "@/components/primitives/last-updated";
import { ListError } from "@/components/primitives/list-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useLiveQuery } from "@/hooks/use-live-query";
import { loadingDraft } from "@/hooks/use-loading-draft";
import { toSearchParams } from "@/services/query-params";

import { useShownPage } from "@/features/pool-stage/hooks/use-shown-page";
import { listPoolStageResults } from "@/features/pool-stage/services/list-pool-stage-results";
import { NO_POOL_STAGE_RESULT_FILTERS, poolStageResultParams } from "@/features/pool-stage/lib/pool-stage-result-query";
import { PoolStageResultList } from "@/features/pool-stage/types/pool-stage-result";
import { poolStageResultDraftKeys } from "@/features/pool/lib/pool-draft-helpers";

import { PoolStageResultsControls } from "./pool-stage-results-controls";
import { PoolStageResultsTable } from "./pool-stage-results-table";
import { usePoolingSearch } from "@/features/pool/components/pooling-search-provider";
import { RefetchingResults } from "./refetching-results";
import { SEARCH_DELAY_MS } from "@/features/pool-stage/constants";

const NO_PARAMS_KEY = toSearchParams({}).toString();

interface PoolStageResultsProps {
  initial: PoolStageResultList;
  eventId: string;
  // Drawn between the controls and the table, for the admin dashboard's Confirm Pool Results.
  actions?: React.ReactNode;
}

export function PoolStageResults({ initial, eventId, actions }: PoolStageResultsProps) {
  const keys = poolStageResultDraftKeys(eventId);
  const [search, setSearch] = usePoolingSearch(eventId);
  const [filters, setFilters] = useState(() => loadingDraft(keys.filters, NO_POOL_STAGE_RESULT_FILTERS));
  const debouncedSearch = useDebouncedValue(search, SEARCH_DELAY_MS);
  const params = poolStageResultParams(debouncedSearch, filters);
  const queryKey = toSearchParams(params).toString();
  const { value, error, updatedAt, failing, retry } = useLiveQuery(
    queryKey,
    (signal) => listPoolStageResults(eventId, params, signal),
    { seed: { key: NO_PARAMS_KEY, value: initial } },
  );
  const shown = useShownPage(queryKey, value, params, { key: NO_PARAMS_KEY, page: initial, query: {} });
  const filtered = shown.key !== NO_PARAMS_KEY;

  let content: React.ReactNode;
  if (error) {
    content = <ListError error={error} retry={retry} />;
  } else {
    content = (
      <>
        <LastUpdated updatedAt={updatedAt} failing={failing} />
        <RefetchingResults refetching={shown.stale} label="Loading pool results">
          {shown.page.data.length === 0 ? (
            <p className="text-sm text-neutral-secondary">
              {filtered ? "No fencers match your search or filters." : "No pool results yet."}
            </p>
          ) : (
            <PoolStageResultsTable results={shown.page.data} statuses={shown.page.options.statuses} />
          )}
        </RefetchingResults>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PoolStageResultsControls
        options={shown.page.options}
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFiltersChange={setFilters}
      />
      {actions}
      {content}
    </div>
  );
}
