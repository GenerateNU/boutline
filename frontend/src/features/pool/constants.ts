import type { PoolStatus } from "@/features/pool/types/pool-board";
import type { PoolSortKey } from "./types/pool-filters";

export const STAT_COLUMNS = ["V", "V/M", "TS", "TR", "Ind"];

export const VIEW_ITEM_CLASS =
  "h-9 border-blue bg-card py-0 text-blue data-[state=on]:bg-blue data-[state=on]:text-white";

// Up to this many fencers the grid stretches to fit a phone; past it the cells keep a fixed size and the
// grid scrolls sideways, with the name column pinned so each row stays readable.
export const MAX_FITTING_FENCERS = 6;

export const STATUSES: PoolStatus[] = ["upcoming", "active", "ended"];

export const SORTS: { value: PoolSortKey; label: string }[] = [
  { value: "number", label: "Pool Number" },
  { value: "start_time", label: "Start time" },
  { value: "strip", label: "Strip" },
];
