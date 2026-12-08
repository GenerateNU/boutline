"use client";

import { useSyncExternalStore } from "react";

import type { PoolBoard } from "@/features/pool/types/pool-board";
import { fetchPinnedPools } from "@/features/pinning/services/pinned-pools-query";
import type { PinnedPool } from "@/features/pinning/types/pinning";
import { useLiveQuery } from "@/lib/hooks/use-live-query";

interface PinnedPoolEntry {
  pool: PoolBoard;
  pin: PinnedPool;
}

interface PinnedPools {
  pools: PinnedPoolEntry[] | null;
  error: string | null;
  updatedAt: number | null;
  failing: boolean;
}

const subscribe = () => () => {};

// pools and error both null means loading. Pools are fetched live, but the pin
// snapshot supplies the event they belong to, which the pool sheet doesn't carry.
function usePinnedPools(pins: PinnedPool[]): PinnedPools {
  // Same hydration gate as usePinnedFencers: pins aren't visible to the server render.
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  // Keyed on ids so toggling another kind of pin doesn't refetch the pools.
  const idsKey = pins.map(({ id }) => id).join(",");
  const { value: boards, error, updatedAt, failing } = useLiveQuery(
    idsKey,
    (signal) => fetchPinnedPools(idsKey ? idsKey.split(",") : [], signal),
    { enabled: hydrated, keepPrevious: true },
  );

  if (!boards) {
    return { pools: null, error, updatedAt, failing };
  }
  // Pins dropped while a refetch is in flight leave at once; a pool the API no longer returns is omitted.
  const pools = pins.flatMap((pin) => {
    const pool = boards.find(({ id }) => id === pin.id);
    return pool ? [{ pool, pin }] : [];
  });
  return { pools, error: null, updatedAt, failing };
}

export { usePinnedPools };
export type { PinnedPoolEntry };
