import { notFound } from "next/navigation";

import { BackButton } from "@/components/primitives/back-button";
import { Text } from "@/components/primitives/text";
import { getEvents } from "@/features/event/services/getEvents";
import { getTournament } from "@/features/tournament/services/getTournament";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";

import { AddEventForm } from "./_components/add-event-form";

interface NewEventPageProps extends PageProps<"/admin/tournaments/[tournamentId]/events/new"> {}

export default async function NewEventPage({ params }: NewEventPageProps) {
  const { tournamentId } = await params;
  const [tournament, role, events] = await Promise.all([
    getTournament(tournamentId),
    getTournamentRole(tournamentId),
    getEvents(tournamentId),
  ]);
  if (!tournament || role !== "admin" || tournament.status === "ended") {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6 font-manrope">
      <div className="flex flex-col gap-2">
        <BackButton href={`/admin/tournaments/${tournamentId}/events`} className="self-start">
          Events
        </BackButton>
        <Text as="h1" variant="title">
          Add Event
        </Text>
      </div>
      <AddEventForm tournamentId={tournamentId} takenNames={events.map(({ name }) => name)} />
    </div>
  );
}
