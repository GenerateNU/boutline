import { useState } from "react";

import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import { PoolBoard, PoolBoardList } from "@/features/pool/types/pool-board";
import { PAGE_LIMIT } from "@/services/get-all-pages";
import { QueryParams } from "@/services/query-params";

import { listEventPools } from "../_services/list-event-pools";
import { useFirstPage } from "./use-first-page";

const NO_POOLS: PoolBoard[] = [];
const NOT_LOADED = { key: "", page: NO_POOLS };

interface PinnedEventPools {
  pools: PoolBoard[];
  error: string | null;
  retry: () => void;
}

// Pinned pools matching the query.
export function usePinnedEventPools(eventId: string, params: QueryParams, queryKey: string): PinnedEventPools {
  const { pinned } = usePinnedItems();
  // API caps ids per request.
  const ids = pinned.pools
    .filter((pool) => pool.eventId === eventId)
    .map((pool) => pool.id)
    .slice(0, PAGE_LIMIT);

  const { page, error, retry } = useFirstPage<PoolBoard[]>(`${queryKey}|${ids.join(",")}`, NOT_LOADED, async () => {
    if (ids.length === 0) {
      return NO_POOLS;
    }
    const { data }: PoolBoardList = await listEventPools(params, ids.length, 0, ids);
    return data;
  });

  // Keeps the last list while refetching.
  const [shown, setShown] = useState(NO_POOLS);
  if (page && page !== shown) {
    setShown(page);
  }

  // On error, drop the kept list: its pins may not match the new query.
  return { pools: error ? NO_POOLS : (page ?? shown), error, retry };
}
