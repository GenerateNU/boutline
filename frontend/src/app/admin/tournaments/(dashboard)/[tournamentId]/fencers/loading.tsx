"use client";

import { useParams, useSearchParams } from "next/navigation";

import { Card } from "@/components/primitives/card";
import { Skeleton } from "@/components/primitives/skeleton";
import { AdminFencerFilterSheet } from "@/features/competitor/components/admin-fencer-filter-sheet";
import { SearchForm } from "@/features/tournament/components/search-form";

import { EditModeRowSkeleton } from "@/features/tournament/components/edit-mode-row-skeleton";

const FENCER_ROWS = Array.from({ length: 6 }, (_, index) => index);

export default function FencersLoading() {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const search = useSearchParams().get("q") ?? "";
  const basePath = `/admin/tournaments/${tournamentId}/fencers`;

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="sr-only">
        Loading fencers
      </p>
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] items-center gap-2.5">
        <SearchForm
          action={basePath}
          label="Search fencers"
          placeholder="Search fencers"
          defaultValue={search}
          suggest={{ tournamentId, sources: [{ kind: "fencers", href: basePath }] }}
        />
        <AdminFencerFilterSheet tournamentId={tournamentId} />
      </div>
      <EditModeRowSkeleton addLabels={["Add Fencers"]} />
      <Card aria-hidden>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium">Check in:</h3>
          <Skeleton className="h-3 w-20" />
        </div>
        <ul className="divide-y divide-outline border-t border-outline">
          {FENCER_ROWS.map((index) => (
            <li key={index} className="flex items-center gap-3 py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className="h-3.5 w-2/3 max-w-56" />
                <Skeleton className="h-3 w-1/2 max-w-40" />
              </div>
              <Skeleton className="h-5 w-16 shrink-0 rounded-full" />
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
