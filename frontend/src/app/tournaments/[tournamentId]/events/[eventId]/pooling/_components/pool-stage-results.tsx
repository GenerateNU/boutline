"use client";

import { useState } from "react";

import { ListError } from "@/components/primitives/list-error";
import { useSyncUrlParams } from "@/features/tournament/hooks/use-sync-url-params";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { loadingDraft } from "@/lib/hooks/use-loading-draft";
import { toSearchParams } from "@/services/query-params";

import { useFirstPage } from "../_hooks/use-first-page";
import { useInitialPoolStageResultFilters } from "../_hooks/use-initial-pool-stage-result-filters";
import { useShownPage } from "../_hooks/use-shown-page";
import { listPoolStageResults } from "../_services/list-pool-stage-results";
import { poolStageResultFiltersToUrlParams } from "../_services/pool-stage-result-filters-params";
import { poolStageResultParams } from "../_services/pool-stage-result-query";
import { PoolStageResultList } from "../_types/pool-stage-result";
import { poolStageResultDraftKeys } from "../pool-draft-helpers";

import { PoolStageResultsControls } from "./pool-stage-results-controls";
import { PoolStageResultsTable } from "./pool-stage-results-table";
import { usePoolingSearch } from "./pooling-search-provider";
import { RefetchingResults } from "./refetching-results";

const SEARCH_DELAY_MS = 300;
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
  const initialFilters = useInitialPoolStageResultFilters();
  const [filters, setFilters] = useState(() => loadingDraft(keys.filters, initialFilters));
  const debouncedSearch = useDebouncedValue(search, SEARCH_DELAY_MS);

  useSyncUrlParams({ ...poolStageResultFiltersToUrlParams(filters), q: debouncedSearch || undefined });

  const params = poolStageResultParams(debouncedSearch, filters);
  const queryKey = toSearchParams(params).toString();
  const { page, error, retry } = useFirstPage(queryKey, { key: NO_PARAMS_KEY, page: initial }, () =>
    listPoolStageResults(eventId, params),
  );
  const shown = useShownPage(queryKey, page, params, { key: NO_PARAMS_KEY, page: initial, query: {} });
  const filtered = shown.key !== NO_PARAMS_KEY;

  let content: React.ReactNode;
  if (error) {
    content = <ListError error={error} retry={retry} />;
  } else {
    content = (
      <RefetchingResults refetching={shown.stale} label="Loading pool results">
        {shown.page.data.length === 0 ? (
          <p className="text-sm text-neutral-secondary">
            {filtered ? "No fencers match your search or filters." : "No pool results yet."}
          </p>
        ) : (
          <PoolStageResultsTable results={shown.page.data} statuses={shown.page.options.statuses} />
        )}
      </RefetchingResults>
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
