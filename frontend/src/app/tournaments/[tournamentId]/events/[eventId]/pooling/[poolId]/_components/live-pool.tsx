"use client";

import { LastUpdated } from "@/components/primitives/last-updated";
import { fetchPoolSheet } from "@/features/pool/services/fetch-pool-sheet";
import { PoolBoard } from "@/features/pool/types/pool-board";
import { PinnedEvent } from "@/features/pinning/types/pinning";
import { useLiveQuery } from "@/lib/hooks/use-live-query";

import { PoolBouts } from "./pool-bouts";
import { PoolHeader } from "./pool-header";

interface LivePoolProps {
  initialPool: PoolBoard;
  poolingPath: string;
  fencersPath: string;
  event: PinnedEvent;
  eventName: string;
  initialBoutId?: string;
}

export function LivePool({ initialPool, poolingPath, fencersPath, event, eventName, initialBoutId }: LivePoolProps) {
  const { value, updatedAt, failing } = useLiveQuery(
    initialPool.id,
    (signal) => fetchPoolSheet(initialPool.id, signal),
    { seed: { key: initialPool.id, value: initialPool } },
  );
  const pool = value ?? initialPool;

  return (
    <>
      <PoolHeader pool={pool} poolingPath={poolingPath} event={event} eventName={eventName} />
      <LastUpdated updatedAt={updatedAt} failing={failing} />
      <PoolBouts pool={pool} fencersPath={fencersPath} initialBoutId={initialBoutId} />
    </>
  );
}
