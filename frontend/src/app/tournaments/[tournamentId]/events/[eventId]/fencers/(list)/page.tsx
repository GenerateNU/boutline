import { Text } from "@/components/primitives/text";
import { FencerBrowser } from "@/features/competitor/components/fencer-browser";
import { getEvent } from "@/features/event/services/getEvent";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";

export default async function EventFencersTab({
  params,
  searchParams,
}: PageProps<"/tournaments/[tournamentId]/events/[eventId]/fencers">) {
  const [{ tournamentId, eventId }, query] = await Promise.all([params, searchParams]);
  const [role, event] = await Promise.all([getTournamentRole(tournamentId), getEvent(eventId)]);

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
        eventName={event?.name ?? ""}
        canEdit={role === "admin"}
      />
    </>
  );
}
