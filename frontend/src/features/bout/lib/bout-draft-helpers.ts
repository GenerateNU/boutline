import { PoolStatus } from "@/features/pool/types/pool-board";

export const NO_STATUSES: PoolStatus[] = [];

// The pool's loading screen parks its search and status filter under these, so they carry over.
export function boutDraftKeys(poolId: string) {
  return { search: `bout-search:${poolId}`, statuses: `bout-statuses:${poolId}` };
}
