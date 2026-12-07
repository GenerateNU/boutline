"use client";

import { useParams, usePathname, useSearchParams } from "next/navigation";

import { Button } from "@/components/primitives/button";
import { ListCardSkeleton } from "@/components/primitives/list-card-skeleton";
import { AdminFencerFilterSheet } from "@/features/competitor/components/admin-fencer-filter-sheet";
import { SearchForm } from "@/features/tournament/components/search-form";

const FENCER_ROWS = Array.from({ length: 6 }, (_, index) => index);

export default function AdminEventFencersLoading() {
  const pathname = usePathname();
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const search = useSearchParams().get("q") ?? "";

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="sr-only">
        Loading fencers
      </p>
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] items-center gap-2.5">
        <SearchForm
          action={pathname}
          label="Search fencers"
          placeholder="Search fencers"
          defaultValue={search}
          suggest={{ tournamentId, sources: [{ kind: "fencers", href: pathname }] }}
        />
        <AdminFencerFilterSheet tournamentId={tournamentId} />
      </div>
      <div className="flex gap-2">
        <Button size="sm" disabled>
          Add Fencers
        </Button>
        <Button size="sm" variant="outline" disabled>
          Edit Mode
        </Button>
      </div>
      <ul aria-hidden className="@container flex flex-col gap-3">
        {FENCER_ROWS.map((index) => (
          <li key={index}>
            <ListCardSkeleton badge details />
          </li>
        ))}
      </ul>
    </div>
  );
}
