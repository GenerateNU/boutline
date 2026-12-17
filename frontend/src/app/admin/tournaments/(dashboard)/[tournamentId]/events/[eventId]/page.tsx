import { notFound, redirect } from "next/navigation";

import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";
import { currentEventStage } from "@/features/event/lib/current-event-stage";
import { getEvent } from "@/features/event/services/get-event";
import { getEventPoolStage } from "@/features/pool-stage/services/get-event-pool-stage";

interface AdminEventPageProps extends PageProps<"/admin/tournaments/[tournamentId]/events/[eventId]"> {}

// Events have no overview tab, so the bare event URL lands on the ongoing stage.
export default async function AdminEventPage({ params }: AdminEventPageProps) {
  const { tournamentId, eventId } = await params;
  const [event, poolStage, directElimination] = await Promise.all([
    getEvent(eventId),
    getEventPoolStage(eventId),
    getEventDirectElimination(eventId),
  ]);
  if (!event) {
    notFound();
  }

  const stage = currentEventStage({
    eventStatus: event.status,
    poolStageStatus: poolStage?.status ?? null,
    hasDirectElimination: directElimination !== null,
  });
  redirect(`/admin/tournaments/${tournamentId}/events/${eventId}/${stage}`);
}
