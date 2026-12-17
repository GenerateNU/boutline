"use client";

import { useParams, useSearchParams } from "next/navigation";

import { Card } from "@/components/primitives/card";
import { Skeleton } from "@/components/primitives/skeleton";
import { SearchForm } from "@/features/tournament/components/search-form";

import { EditModeRowSkeleton } from "@/features/tournament/components/edit-mode-row-skeleton";
import { RefereeFilterSheet } from "@/features/referee/components/referee-filter-sheet";

const REFEREE_ROWS = Array.from({ length: 5 }, (_, index) => index);

// A client component so it can read the id from the URL; loading screens get no route params.
export default function RefereesLoading() {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const search = useSearchParams().get("q") ?? "";

  return (
    <div className="flex flex-col gap-4">
      <span role="status" className="sr-only">
        Loading referees
      </span>
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] items-center gap-2.5">
        <SearchForm
          action={`/admin/tournaments/${tournamentId}/referees`}
          label="Search referees"
          placeholder="Search referees"
          defaultValue={search}
        />
        {/* Filters go into the URL, so they apply once the roster loads. The Event and Pool lists and the
            admin-only Email field need the page's data, so they fill in then. */}
        <RefereeFilterSheet tournamentId={tournamentId} canSearchEmails={false} events={[]} />
      </div>
      <EditModeRowSkeleton addLabels={["Add Referees"]} className="gap-2" />
      <ul aria-hidden className="flex flex-col gap-3 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] lg:items-start lg:gap-4">
        {REFEREE_ROWS.map((index) => (
          <li key={index}>
            <Card className="flex-row items-center gap-3 p-4">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-5 w-40" />
                <div className="flex items-center gap-1.5">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-4 w-12" />
                </div>
              </div>
              <Skeleton className="size-5 rounded-full" />
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
