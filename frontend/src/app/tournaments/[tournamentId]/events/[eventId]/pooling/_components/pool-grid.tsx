"use client";

import { PinnedFirstList } from "@/features/pinning/components/pinned-first-list";
import { PinnedEvent } from "@/types/pinning";
import { PoolBoard } from "@/types/pool-board";

import { poolTitle } from "@/lib/pool/pool-title";

import { PoolCard } from "@/features/pool/components/pool-card";

interface PoolGridProps {
  pools: PoolBoard[];
  emptyMessage: string;
  poolingPath: string;
  event: PinnedEvent;
}

export function PoolGrid({ pools, emptyMessage, poolingPath, event }: PoolGridProps) {
  if (pools.length === 0) {
    return <p className="text-sm text-neutral-secondary">{emptyMessage}</p>;
  }
  return (
    <PinnedFirstList
      aria-label="Pools"
      className="flex flex-col gap-6 lg:grid lg:grid-cols-3"
      entries={pools.map((pool) => ({
        key: pool.id,
        label: poolTitle(pool),
        pin: { kind: "pool", item: { ...event, id: pool.id } },
        node: <PoolCard pool={pool} poolingPath={poolingPath} event={event} className="h-full" />,
      }))}
    />
  );
}
