"use client";

import { useParams } from "next/navigation";

import { BackButton } from "@/components/primitives/back-button";
import { Card } from "@/components/primitives/card";
import { SearchBar } from "@/components/primitives/search-bar";
import { Skeleton } from "@/components/primitives/skeleton";
import { useLoadingDraft } from "@/lib/hooks/use-loading-draft";

import { EditModeRowSkeleton } from "../../../../_components/edit-mode-row-skeleton";
import { BoutStatusFilterSheet } from "./_components/bout-status-filter-sheet";
import { boutDraftKeys } from "./bout-draft-helpers";
import { useInitialBoutFilters } from "./_hooks/use-initial-bout-filters";

const BOUT_CARDS = Array.from({ length: 3 }, (_, index) => index);

// A loading screen receives no params, so the back link and the initial filters both read the
// URL. The search and status filter work before the bouts arrive, and carry over once they do.
export default function AdminPoolLoading() {
  const { tournamentId, eventId, poolId } = useParams<{ tournamentId: string; eventId: string; poolId: string }>();
  const keys = boutDraftKeys(poolId);
  const initialFilters = useInitialBoutFilters();
  const [search, setSearch] = useLoadingDraft(keys.search, initialFilters.search);
  const [statuses, setStatuses] = useLoadingDraft(keys.statuses, initialFilters.statuses);

  return (
    <div className="flex flex-col gap-6 font-manrope">
      <p role="status" className="sr-only">
        Loading pool
      </p>
      <div className="flex flex-col gap-2">
        <BackButton href={`/admin/tournaments/${tournamentId}/events/${eventId}`} aria-label="Back to Pools" className="self-start">
          Pools
        </BackButton>
        <Skeleton className="h-7 w-48" />
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex max-w-[calc(var(--container-mobile)-2rem)] gap-2">
          <SearchBar
            className="flex-1"
            placeholder="Search fencers and clubs"
            aria-label="Search fencers"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <BoutStatusFilterSheet statuses={statuses} onApply={setStatuses} />
        </div>
        <EditModeRowSkeleton className="self-start" />
        <div aria-hidden className="flex flex-col gap-4 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] lg:items-start">
          {BOUT_CARDS.map((index) => (
            <Card key={index} className="gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-10 w-full" />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
