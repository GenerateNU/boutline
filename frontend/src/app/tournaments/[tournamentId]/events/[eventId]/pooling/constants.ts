import type { PoolStatus } from "@/features/pool/types/pool-board";
import type { PoolSortKey } from "./_types/pool-filters";

export const STATUSES: PoolStatus[] = ["upcoming", "active", "ended"];

export const SORTS: { value: PoolSortKey; label: string }[] = [
  { value: "number", label: "Pool Number" },
  { value: "start_time", label: "Start time" },
  { value: "strip", label: "Strip" },
];
