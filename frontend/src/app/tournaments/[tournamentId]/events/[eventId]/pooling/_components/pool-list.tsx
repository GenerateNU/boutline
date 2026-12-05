"use client";

import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import type { PinnedEvent } from "@/features/pinning/types/pinning";
import { PoolBoardList } from "@/features/pool/types/pool-board";

import { usePinnedEventPools } from "../_hooks/use-pinned-event-pools";
import { useFirstPage } from "../_hooks/use-first-page";
import { useShownPage } from "../_hooks/use-shown-page";
import { usePoolFilters } from "../_hooks/use-pool-filters";
import { listEventPools } from "../_services/list-event-pools";
import { noPoolsMessage } from "../_services/no-pools-message";
import { poolFilterOptions } from "../_services/pool-filter-options";
import { DEFAULT_POOL_FILTERS, POOL_PAGE_SIZE, poolListParams, poolQueryKey } from "../_services/pool-list-query";

import { PoolFilterChips } from "./pool-filter-chips";
import { PoolFilterSheet } from "./pool-filter-sheet";
import { PoolGrid } from "./pool-grid";
import { PoolSearch } from "./pool-search";
import { RefetchingResults } from "./refetching-results";

interface PoolListProps {
  initial: PoolBoardList;
  poolingPath: string;
  event: PinnedEvent;
}

const IGNORE_END = () => {};

export function PoolList({ initial, poolingPath, event }: PoolListProps) {
  const { search, setSearch, filters, setFilters, debouncedSearch, params, queryKey } = usePoolFilters(event.eventId);
  // Unfiltered, so stable.
  const options = poolFilterOptions(initial.options);
  const seedParams = poolListParams(event.eventId, "", DEFAULT_POOL_FILTERS);
  const seedKey = poolQueryKey(seedParams);
  const { page, error, retry } = useFirstPage(queryKey, { key: seedKey, page: initial }, () =>
    listEventPools(params, POOL_PAGE_SIZE, 0),
  );
  const shown = useShownPage(queryKey, page, params, { key: seedKey, page: initial, params: seedParams });
  const pinned = usePinnedEventPools(event.eventId, params, queryKey);

  let results: React.ReactNode;
  if (error) {
    results = (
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
    results = (
      <RefetchingResults refetching={shown.stale} label="Loading pools">
        <PoolGrid
          key={shown.key}
          page={shown.page}
          params={shown.params}
          pinned={pinned}
          emptyMessage={noPoolsMessage(debouncedSearch, filters)}
          poolingPath={poolingPath}
          event={event}
        />
      </RefetchingResults>
    );
  }

  return (
    <div className="flex flex-col gap-6 font-manrope">
      {/* The mobile column minus its gutters, so the search is as long as on a phone. It
          sticks while the page scrolls down the pools, like the tableau's search and rounds. */}
      <div className="sticky top-4 z-20 flex max-w-[calc(var(--container-mobile)-2rem)] gap-2">
        <PoolSearch value={search} onChange={setSearch} options={options} />
        <PoolFilterSheet filters={filters} options={options} onApply={setFilters} />
      </div>
      <PoolFilterChips filters={filters} onChange={setFilters} />
      {results}
    </div>
  );
}
