import { notFound } from "next/navigation";

import { BackButton } from "@/components/primitives/back-button";
import { Text } from "@/components/primitives/text";
import { FencerBrowser } from "@/features/competitor/components/fencer-browser";
import { getCompetitors } from "@/features/competitor/services/get-competitors";

export default async function ClubPage({
  params,
  searchParams,
}: PageProps<"/tournaments/[tournamentId]/clubs/[clubName]">) {
  const [{ tournamentId, clubName }, query] = await Promise.all([params, searchParams]);
  const name = decodeURIComponent(clubName);

  const { total } = await getCompetitors(tournamentId, 1, 0, { team: name, exactTeam: "true" });
  if (total === 0) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-4">
      <BackButton href={`/tournaments/${tournamentId}/clubs`} className="self-start">
        Clubs
      </BackButton>
      <Text as="h2" variant="title" className="uppercase">
        {name}
      </Text>
      <Text>
        {total} {total === 1 ? "Fencer" : "Fencers"}
      </Text>
      <FencerBrowser
        tournamentId={tournamentId}
        basePath={`/tournaments/${tournamentId}/clubs/${clubName}`}
        query={query}
        club={name}
      />
    </div>
  );
}
