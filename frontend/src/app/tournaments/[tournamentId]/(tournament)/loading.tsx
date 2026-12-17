"use client";

import { useParams } from "next/navigation";

import { BackButton } from "@/components/primitives/back-button";
import { Skeleton } from "@/components/primitives/skeleton";
import { TabPageOnly } from "@/components/primitives/tab-page-only";

import { TournamentTabBody } from "@/features/tournament/components/tournament-tab-body";
import { TournamentTabNav } from "@/features/tournament/components/tournament-tab-nav";
import { TournamentTabTitle } from "@/features/tournament/components/tournament-tab-title";

// The route group exists so this boundary covers the tabs' layout, which fetches the
// tournament, without covering event pages. Only the name shimmers; each tab's own
// skeleton follows once the layout resolves.
export default function TournamentLoading() {
  const { tournamentId } = useParams<{ tournamentId: string }>();

  return (
    <div className="flex flex-col">
      <span role="status" className="sr-only">
        Loading tournament
      </span>
      <TournamentTabNav />
      <TournamentTabBody>
        <TabPageOnly basePath={`/tournaments/${tournamentId}`}>
          <BackButton href="/tournaments" className="self-start">
            All tournaments
          </BackButton>
          <TournamentTabTitle tournamentId={tournamentId}>
            <Skeleton className="h-7 w-2/3 max-w-80" />
          </TournamentTabTitle>
        </TabPageOnly>
      </TournamentTabBody>
    </div>
  );
}
