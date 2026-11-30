"use client";

import { useParams, useSearchParams } from "next/navigation";

import { Card, CardTitle } from "@/components/primitives/card";
import { Skeleton } from "@/components/primitives/skeleton";
import { SearchForm } from "@/features/tournament/components/search-form";

import { RefereeFilterSheet } from "./_components/referee-filter-sheet";
import { PoolOption } from "./_services/get-tournament-pools";

const REFEREE_ROWS = Array.from({ length: 5 }, (_, index) => index);
const NO_POOLS: PoolOption[] = [];

// A client component so it can read the id from the URL; loading screens get no route params.
export default function RefereesLoading() {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const search = useSearchParams().get("q") ?? "";

  return (
    <div className="flex flex-col gap-4">
      <span role="status" className="sr-only">
        Loading referees
      </span>
      <div className="flex items-center gap-2.5">
        <SearchForm
          action={`/admin/tournaments/${tournamentId}/referees`}
          label="Search referees"
          placeholder="Search referees"
          defaultValue={search}
        />
        {/* Filters go into the URL, so they apply once the roster loads. The Pool list and the
            admin-only Email field need the page's data, so they fill in then. */}
        <RefereeFilterSheet tournamentId={tournamentId} canSearchEmails={false} pools={NO_POOLS} />
      </div>
      <Skeleton className="h-10 w-32 self-start rounded-md" />
      <Card className="gap-0 px-3.5 pt-3.5 pb-1">
        <CardTitle className="border-b border-outline pb-3 text-xl text-obsidian">
          Referees:
        </CardTitle>
        <ul aria-hidden className="divide-y divide-outline">
          {REFEREE_ROWS.map((index) => (
            <li key={index} className="flex items-center gap-3 py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-5 w-40" />
                <div className="flex items-center gap-1.5">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-4 w-12" />
                </div>
              </div>
              <Skeleton className="h-8 min-w-20 rounded-md" />
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
