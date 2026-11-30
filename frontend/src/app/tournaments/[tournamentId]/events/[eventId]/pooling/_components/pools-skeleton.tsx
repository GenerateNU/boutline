"use client";

import { useParams } from "next/navigation";

import { Button } from "@/components/primitives/button";
import { SegmentedButton, SegmentedButtonItem } from "@/components/primitives/segmented-button";
import { Skeleton } from "@/components/primitives/skeleton";
import { useLoadingDraft } from "@/lib/hooks/use-loading-draft";
import { useSessionStorage } from "@/lib/hooks/use-session-storage";

import { defaultPoolFilters } from "../_services/apply-pool-filters";
import { poolDraftKeys, poolingSearchKey } from "../pool-draft-helpers";

import { VIEW_ITEM_CLASS } from "./pool-card";
import { PoolFilterSheet } from "./pool-filter-sheet";
import { PoolSearch } from "./pool-search";
import { PoolTableSkeleton } from "./pool-table-skeleton";

const CARDS = Array.from({ length: 3 }, (_, index) => index);
const NO_OPTIONS = { fencers: [], clubs: [], poolNumbers: [] };

// The search and filters work before the pools arrive, and carry over once they do.
export function PoolsSkeleton() {
  const { eventId } = useParams<{ eventId: string }>();
  const keys = poolDraftKeys(eventId);
  const [search, setSearch] = useSessionStorage(poolingSearchKey(eventId), "");
  const [filters, setFilters] = useLoadingDraft(keys.filters, defaultPoolFilters);

  return (
    <div className="flex flex-col gap-6 font-manrope">
      <span role="status" className="sr-only">
        Loading pools
      </span>
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] gap-2">
        <PoolSearch value={search} onChange={setSearch} options={NO_OPTIONS} />
        <PoolFilterSheet filters={filters} options={NO_OPTIONS} onApply={setFilters} />
      </div>
      <ul aria-hidden className="flex flex-col gap-6 lg:grid lg:grid-cols-3">
        {CARDS.map((index) => (
          <li
            key={index}
            className="flex flex-col gap-4 rounded-[12px] border border-outline bg-card p-4 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 flex-1" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="size-6 rounded-full" />
            </div>
            <SegmentedButton
              type="single"
              value="bouts"
              disabled
              className="flex w-full rounded-md border-blue"
            >
              <SegmentedButtonItem value="bouts" className={VIEW_ITEM_CLASS}>
                Bouts
              </SegmentedButtonItem>
              <SegmentedButtonItem value="standings" className={VIEW_ITEM_CLASS}>
                Standings
              </SegmentedButtonItem>
            </SegmentedButton>
            <PoolTableSkeleton />
            <Button variant="outline" disabled className="w-full">
              View pool
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
