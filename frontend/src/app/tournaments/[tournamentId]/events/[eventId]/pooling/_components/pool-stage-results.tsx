"use client";

import { useState } from "react";

import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { loadingDraft } from "@/lib/hooks/use-loading-draft";
import { toSearchParams } from "@/services/query-params";

import { useFirstPage } from "../_hooks/use-first-page";
import { useShownPage } from "../_hooks/use-shown-page";
import { listPoolStageResults } from "../_services/list-pool-stage-results";
import {
  NO_POOL_STAGE_RESULT_FILTERS,
  POOL_STAGE_RESULT_PAGE_SIZE,
  poolStageResultParams,
} from "../_services/pool-stage-result-query";
import { PoolStageResultList } from "../_types/pool-stage-result";
import { poolStageResultDraftKeys } from "../pool-draft-helpers";

import { PoolStageResultsControls } from "./pool-stage-results-controls";
import { PoolStageResultsList } from "./pool-stage-results-list";
import { usePoolingSearch } from "./pooling-search-provider";
import { RefetchingResults } from "./refetching-results";

const SEARCH_DELAY_MS = 300;
const NO_PARAMS_KEY = toSearchParams({}).toString();
const IGNORE_END = () => {};

interface PoolStageResultsProps {
  initial: PoolStageResultList;
  eventId: string;
}

export function PoolStageResults({ initial, eventId }: PoolStageResultsProps) {
  const keys = poolStageResultDraftKeys(eventId);
  const [search, setSearch] = usePoolingSearch(eventId);
  const [filters, setFilters] = useState(() => loadingDraft(keys.filters, NO_POOL_STAGE_RESULT_FILTERS));
  const debouncedSearch = useDebouncedValue(search, SEARCH_DELAY_MS);
  const params = poolStageResultParams(debouncedSearch, filters);
  const queryKey = toSearchParams(params).toString();
  const { page, error, retry } = useFirstPage(queryKey, { key: NO_PARAMS_KEY, page: initial }, () =>
    listPoolStageResults(eventId, params, POOL_STAGE_RESULT_PAGE_SIZE, 0),
  );
  const shown = useShownPage(queryKey, page, params, { key: NO_PARAMS_KEY, page: initial, params: {} });
  const filtered = shown.key !== NO_PARAMS_KEY;

  let content: React.ReactNode;
  if (error) {
    content = (
      <InfiniteListEnd
        loading={false}
        hasMore={false}
        error={error}
        endRef={IGNORE_END}
        retry={retry}
        loadedMore={false}
        endLabel=""
      />
    );
  } else {
    content = (
      <RefetchingResults refetching={shown.stale} label="Loading pool results">
        {shown.page.total === 0 ? (
          <p className="text-sm text-neutral-secondary">
            {filtered ? "No fencers match your search or filters." : "No pool results yet."}
          </p>
        ) : (
          <PoolStageResultsList key={shown.key} eventId={eventId} page={shown.page} params={shown.params} />
        )}
      </RefetchingResults>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PoolStageResultsControls
        options={initial.options}
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFiltersChange={setFilters}
      />
      {content}
    </div>
  );
}
