import { fetchPoolSheet } from "@/features/pool/services/fetch-pool-sheet";
import { PoolBoard } from "@/features/pool/types/pool-board";
import { useLiveQuery } from "@/hooks/use-live-query";

export function useLivePool(initialPool: PoolBoard) {
  const { value, updatedAt, failing } = useLiveQuery(
    initialPool.id,
    (signal) => fetchPoolSheet(initialPool.id, signal),
    { seed: { key: initialPool.id, value: initialPool } },
  );

  return { pool: value ?? initialPool, updatedAt, failing };
}
