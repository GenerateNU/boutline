"use client";

import { useState } from "react";

import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { loadingDraft } from "@/lib/hooks/use-loading-draft";
import { toSearchParams } from "@/services/query-params";

import { useFirstPage } from "../_hooks/use-first-page";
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
import { PoolStageResultsTableSkeleton } from "./pool-stage-results-table-skeleton";
import { usePoolingSearch } from "./pooling-search-provider";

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
  const filtered = queryKey !== NO_PARAMS_KEY;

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
  } else if (!page) {
    content = <PoolStageResultsTableSkeleton />;
  } else if (page.total === 0) {
    content = (
      <p className="text-sm text-neutral-secondary">
        {filtered ? "No fencers match your search or filters." : "No pool results yet."}
      </p>
    );
  } else {
    content = <PoolStageResultsList key={queryKey} eventId={eventId} page={page} params={params} />;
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
