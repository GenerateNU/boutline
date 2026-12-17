import { Background } from "@/components/primitives/background";
import { notFound } from "next/navigation";

import { getEvent } from "@/features/event/services/get-event";
import { getEventPoolStage } from "@/features/pool-stage/services/get-event-pool-stage";
import { getTournamentRole } from "@/features/tournament/services/get-tournament-role";

import { EventSettingsDetails } from "@/features/event/components/event-settings-details";
import { EventSettingsForm } from "@/features/event/components/event-settings-form";

export default async function SettingsTab({
  params,
}: PageProps<"/admin/tournaments/[tournamentId]/events/[eventId]/settings">) {
  const { tournamentId, eventId } = await params;
  const [event, role, poolStage] = await Promise.all([
    getEvent(eventId),
    getTournamentRole(tournamentId),
    getEventPoolStage(eventId),
  ]);
  if (!event) {
    notFound();
  }

  // Only admins get the form; the backend guards the write anyway.
  return (
    <>
      <Background version={6} className="opacity-25" />
      {role === "admin" ? (
        <EventSettingsForm event={event} poolStage={poolStage} />
      ) : (
        <EventSettingsDetails event={event} poolStage={poolStage} />
      )}
    </>
  );
}
