"use client";

import { ListError } from "@/components/primitives/list-error";
import { PinnedEvent } from "@/features/pinning/types/pinning";
import { PoolBoardList } from "@/features/pool/types/pool-board";

import { useFirstPage } from "../_hooks/use-first-page";
import { useShownPage } from "../_hooks/use-shown-page";
import { usePoolFilters } from "../_hooks/use-pool-filters";
import { listEventPools } from "../_services/list-event-pools";
import { noPoolsMessage } from "../_services/no-pools-message";
import { poolFilterOptions } from "../_services/pool-filter-options";
import { DEFAULT_POOL_FILTERS, poolListParams, poolQueryKey } from "../_services/pool-list-query";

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

export function PoolList({ initial, poolingPath, event }: PoolListProps) {
  const { search, setSearch, filters, setFilters, debouncedSearch, params, queryKey } = usePoolFilters(event.eventId);
  const seedParams = poolListParams(event.eventId, "", DEFAULT_POOL_FILTERS);
  const seedKey = poolQueryKey(seedParams);
  const { page, error, retry } = useFirstPage(queryKey, { key: seedKey, page: initial }, () =>
    listEventPools(params),
  );
  const shown = useShownPage(
    queryKey,
    page,
    { search: debouncedSearch, filters },
    { key: seedKey, page: initial, query: { search: "", filters: DEFAULT_POOL_FILTERS } },
  );
  const options = poolFilterOptions(shown.page.options);

  let results: React.ReactNode;
  if (error) {
    results = <ListError error={error} retry={retry} />;
  } else {
    results = (
      <RefetchingResults refetching={shown.stale} label="Loading pools">
        <PoolGrid
          pools={shown.page.data}
          emptyMessage={noPoolsMessage(shown.query.search, shown.query.filters)}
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
        <PoolSearch
          value={search}
          onChange={setSearch}
          onPick={(filter, value) => {
            setFilters({ ...filters, [filter]: value });
            setSearch("");
          }}
          options={options}
        />
        <PoolFilterSheet filters={filters} options={options} onApply={setFilters} />
      </div>
      <PoolFilterChips filters={filters} onChange={setFilters} />
      {results}
    </div>
  );
}
