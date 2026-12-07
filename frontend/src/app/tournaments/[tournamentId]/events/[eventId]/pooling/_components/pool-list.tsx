"use client";

import { PinnedFirstList } from "@/features/pinning/components/pinned-first-list";
import type { PinnedEvent } from "@/features/pinning/types/pinning";

import { usePoolFilters } from "../_hooks/use-pool-filters";
import { noPoolsMessage } from "../_services/no-pools-message";
import { poolTitle } from "../_services/pool-title";
import type { PoolBoard } from "@/features/pool/types/pool-board";

import { PoolCard } from "./pool-card";
import { PoolFilterSheet } from "./pool-filter-sheet";
import { PoolSearch } from "./pool-search";

interface PoolListProps {
  pools: PoolBoard[];
  poolingPath: string;
  event: PinnedEvent;
}

export function PoolList({ pools, poolingPath, event }: PoolListProps) {
  const { search, setSearch, filters, setFilters, matches, options } = usePoolFilters(pools, event.eventId);

  return (
    <div className="flex flex-col gap-6 font-manrope">
      {/* The mobile column minus its gutters, so the search is as long as on a phone. It
          sticks while the page scrolls down the pools, like the tableau's search and rounds. */}
      <div className="sticky top-4 z-20 flex max-w-[calc(var(--container-mobile)-2rem)] gap-2">
        <PoolSearch value={search} onChange={setSearch} options={options} />
        <PoolFilterSheet filters={filters} options={options} onApply={setFilters} />
      </div>
      {matches.length > 0 ? (
        <PinnedFirstList
          aria-label="Pools"
          className="flex flex-col gap-6 lg:grid lg:grid-cols-3"
          entries={matches.map((pool) => ({
            key: pool.id,
            label: poolTitle(pool),
            pin: { kind: "pool", item: { ...event, id: pool.id } },
            node: <PoolCard pool={pool} poolingPath={poolingPath} event={event} className="h-full" />,
          }))}
        />
      ) : (
        <p className="text-sm text-neutral-secondary">{noPoolsMessage(search, filters)}</p>
      )}
    </div>
  );
}
