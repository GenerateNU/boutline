import type { PoolFilters } from "./pool-filters";

export type PoolSearchPick = keyof Pick<PoolFilters, "fencer" | "club">;
