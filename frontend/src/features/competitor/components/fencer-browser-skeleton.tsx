"use client";

import { useParams, usePathname, useSearchParams } from "next/navigation";

import { ListCardSkeleton } from "@/components/primitives/list-card-skeleton";
import { FencerFilterSheet } from "@/features/competitor/components/fencer-filter-sheet";
import { SearchForm } from "@/features/tournament/components/search-form";

const ROWS = Array.from({ length: 6 }, (_, index) => index);

// Shared by the tournament and event Fencers tabs and the club page, so the form posts to the
// current path and reads the tournament id from the URL.
function FencerBrowserSkeleton() {
  const pathname = usePathname();
  const { tournamentId, eventId, clubName } = useParams<{
    tournamentId: string;
    eventId?: string;
    clubName?: string;
  }>();
  const search = useSearchParams().get("q") ?? "";

  return (
    <>
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] items-center gap-2.5">
        <SearchForm
          action={pathname}
          label="Search fencers"
          placeholder="Search fencers"
          defaultValue={search}
          suggest={{ tournamentId, sources: [{ kind: "fencers", href: pathname }] }}
        />
        <FencerFilterSheet
          tournamentId={tournamentId}
          scope={eventId ? "event" : "tournament"}
          showClub={!clubName}
        />
      </div>

      <ul aria-hidden className="@container flex flex-col gap-3">
        {ROWS.map((index) => (
          <li key={index}>
            <ListCardSkeleton badge details />
          </li>
        ))}
      </ul>
    </>
  );
}

export { FencerBrowserSkeleton };
