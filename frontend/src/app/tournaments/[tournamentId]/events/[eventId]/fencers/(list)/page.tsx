import { Text } from "@/components/primitives/text";
import { FencerBrowser } from "@/features/competitor/components/fencer-browser";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";
import { optionalRequest } from "@/services/optional-request";

export default async function EventFencersTab({
  params,
  searchParams,
}: PageProps<"/tournaments/[tournamentId]/events/[eventId]/fencers">) {
  const [{ tournamentId, eventId }, query] = await Promise.all([params, searchParams]);
  const role = await optionalRequest(getTournamentRole(tournamentId));

  return (
    <>
      <Text as="h2" variant="title">
        Fencers
      </Text>
      <FencerBrowser
        tournamentId={tournamentId}
        basePath={`/tournaments/${tournamentId}/events/${eventId}/fencers`}
        query={query}
        eventId={eventId}
        canEdit={role === "admin"}
      />
    </>
  );
}
