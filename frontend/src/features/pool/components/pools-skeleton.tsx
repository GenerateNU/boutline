"use client";

import { useParams } from "next/navigation";

import { useLoadingDraft } from "@/hooks/use-loading-draft";

import { useInitialPoolFilters } from "@/features/pool/hooks/use-initial-pool-filters";
import { poolDraftKeys } from "@/features/pool/lib/pool-draft-helpers";

import { PoolCardsSkeleton } from "./pool-cards-skeleton";
import { PoolFilterChips } from "./pool-filter-chips";
import { PoolFilterSheet } from "./pool-filter-sheet";
import { PoolSearch } from "./pool-search";
import { usePoolingSearchWhileLoading } from "@/features/pool/components/pooling-search-provider";

const NO_OPTIONS = { fencers: [], clubs: [], poolNumbers: [] };

// The search and filters work before the pools arrive, and carry over once they do.
export function PoolsSkeleton() {
  const { eventId } = useParams<{ eventId: string }>();
  const keys = poolDraftKeys(eventId);
  const [search, setSearch] = usePoolingSearchWhileLoading(eventId);
  const [filters, setFilters] = useLoadingDraft(keys.filters, useInitialPoolFilters());

  return (
    <div className="flex flex-col gap-6 font-manrope">
      <span role="status" className="sr-only">
        Loading pools
      </span>
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] gap-2">
        <PoolSearch
          value={search}
          onChange={setSearch}
          onPick={(filter, value) => {
            setFilters({ ...filters, [filter]: value });
            setSearch("");
          }}
          options={NO_OPTIONS}
        />
        <PoolFilterSheet filters={filters} options={NO_OPTIONS} onApply={setFilters} />
      </div>
      <PoolFilterChips filters={filters} onChange={setFilters} />
      <PoolCardsSkeleton />
    </div>
  );
}
