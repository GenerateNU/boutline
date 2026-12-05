"use client";

import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { PinnedFirstList } from "@/features/pinning/components/pinned-first-list";
import { PinnedEvent } from "@/features/pinning/types/pinning";
import { PoolBoard, PoolBoardList } from "@/features/pool/types/pool-board";
import { useInfiniteList } from "@/lib/hooks/use-infinite-list";
import { QueryParams } from "@/services/query-params";

import { listEventPools } from "../_services/list-event-pools";
import { POOL_PAGE_SIZE } from "../_services/pool-list-query";
import { poolTitle } from "../_services/pool-title";

import { PoolCard } from "./pool-card";

interface PoolGridProps {
  // First page and its params.
  page: PoolBoardList;
  params: QueryParams;
  pinned: PoolBoard[];
  emptyMessage: string;
  poolingPath: string;
  event: PinnedEvent;
}

function withoutDuplicates(pools: PoolBoard[]): PoolBoard[] {
  const seen = new Set<string>();
  return pools.filter((pool) => !seen.has(pool.id) && seen.add(pool.id));
}

// Keyed per query.
export function PoolGrid({ page, params, pinned, emptyMessage, poolingPath, event }: PoolGridProps) {
  const { items, ...end } = useInfiniteList(page.data, page.total, async (offset) => {
    const { data } = await listEventPools(params, POOL_PAGE_SIZE, offset);
    return data;
  });
  // Loaded copy wins.
  const pools = withoutDuplicates([...items, ...pinned]);

  if (pools.length === 0) {
    return <p className="text-sm text-neutral-secondary">{emptyMessage}</p>;
  }
  return (
    <div className="flex flex-col gap-6">
      <PinnedFirstList
        aria-label="Pools"
        className="flex flex-col gap-6 lg:grid lg:grid-cols-3"
        entries={pools.map((pool) => ({
          key: pool.id,
          label: poolTitle(pool),
          pin: { kind: "pool", item: { ...event, id: pool.id } },
          node: <PoolCard pool={pool} poolingPath={poolingPath} event={event} />,
        }))}
      />
      <InfiniteListEnd {...end} endLabel={`All ${items.length} pools shown`} />
    </div>
  );
}
