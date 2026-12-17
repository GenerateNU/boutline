"use client";

import { LastUpdated } from "@/components/primitives/last-updated";
import { PoolBoard } from "@/features/pool/types/pool-board";
import { PinnedEvent } from "@/features/pinning/types/pinning";

import { useLivePool } from "@/features/pool/hooks/use-live-pool";
import { PoolBouts } from "./pool-bouts";
import { PoolHeader } from "./pool-header";

interface LivePoolProps {
  initialPool: PoolBoard;
  poolingPath: string;
  event: PinnedEvent;
  eventName: string;
  initialBoutId?: string;
}

export function LivePool({ initialPool, poolingPath, event, eventName, initialBoutId }: LivePoolProps) {
  const { pool, updatedAt, failing } = useLivePool(initialPool);

  return (
    <>
      <PoolHeader pool={pool} poolingPath={poolingPath} event={event} eventName={eventName} />
      <LastUpdated updatedAt={updatedAt} failing={failing} />
      <PoolBouts pool={pool} initialBoutId={initialBoutId} />
    </>
  );
}
