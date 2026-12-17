"use client";

import { LastUpdated } from "@/components/primitives/last-updated";
import { ListError } from "@/components/primitives/list-error";
import { PinnedEvent } from "@/features/pinning/types/pinning";
import { PoolBoardList } from "@/features/pool/types/pool-board";

import { usePoolList } from "../_hooks/use-pool-list";
import { noPoolsMessage } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_lib/no-pools-message";
import { poolFilterOptions } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_lib/pool-filter-options";

import { PoolFilterChips } from "./pool-filter-chips";
import { PoolFilterSheet } from "./pool-filter-sheet";
import { PoolGrid } from "./pool-grid";
import { PoolSearch } from "./pool-search";
import { RefetchingResults } from "@/features/pool-stage/components/refetching-results";

interface PoolListProps {
  initial: PoolBoardList;
  poolingPath: string;
  event: PinnedEvent;
}

export function PoolList({ initial, poolingPath, event }: PoolListProps) {
  const { search, setSearch, filters, setFilters, shown, error, updatedAt, failing, retry } = usePoolList(
    event.eventId,
    initial,
  );
  const options = poolFilterOptions(shown.page.options);

  let results: React.ReactNode;
  if (error) {
    results = <ListError error={error} retry={retry} />;
  } else {
    results = (
      <>
        <LastUpdated updatedAt={updatedAt} failing={failing} />
        <RefetchingResults refetching={shown.stale} label="Loading pools">
          <PoolGrid
            pools={shown.page.data}
            emptyMessage={noPoolsMessage(shown.query.search, shown.query.filters)}
            poolingPath={poolingPath}
            event={event}
          />
        </RefetchingResults>
      </>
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
