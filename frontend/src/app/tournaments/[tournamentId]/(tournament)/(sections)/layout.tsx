import { notFound } from "next/navigation";

import { BackButton } from "@/components/primitives/back-button";
import { TabPageOnly } from "@/components/primitives/tab-page-only";
import { Text } from "@/components/primitives/text";
import { getTournament } from "@/features/tournament/services/get-tournament";

import { RememberTournamentName } from "@/features/tournament/components/remember-tournament-name";
import { TournamentTabBody } from "@/features/tournament/components/tournament-tab-body";
import { TournamentTabNav } from "@/features/tournament/components/tournament-tab-nav";
import { TournamentTabTitle } from "@/features/tournament/components/tournament-tab-title";

// A route group, so the tournament tabs skip event pages, which carry their own tab bar.
// The tournament is fetched here once: the layout stays mounted across tab switches.
export default async function TournamentSectionsLayout({
  children,
  params,
}: LayoutProps<"/tournaments/[tournamentId]">) {
  const { tournamentId } = await params;

  const tournament = await getTournament(tournamentId);
  if (!tournament) {
    notFound();
  }

  return (
    <>
      <RememberTournamentName tournamentId={tournament.id} name={tournament.name} />
      <TournamentTabNav />
      <TournamentTabBody>
        <TabPageOnly
          basePath={`/tournaments/${tournamentId}`}
          fallback={<h1 className="sr-only">{tournament.name}</h1>}
        >
          <BackButton href="/tournaments" className="self-start">
            All tournaments
          </BackButton>
          <TournamentTabTitle tournamentId={tournament.id}>
            <Text as="h1" variant="title" className="uppercase">
              {tournament.name}
            </Text>
          </TournamentTabTitle>
        </TabPageOnly>
        {children}
      </TournamentTabBody>
    </>
  );
}
