import { notFound, redirect } from "next/navigation";

import { hasTableauBegun } from "@/features/direct-elimination/lib/has-tableau-begun";
import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";
import { currentEventStage } from "@/features/event/lib/current-event-stage";
import { getEvent } from "@/features/event/services/get-event";
import { getEventPoolStage } from "@/features/pool-stage/services/get-event-pool-stage";

interface EventPageProps extends PageProps<"/tournaments/[tournamentId]/events/[eventId]"> {}

const SEGMENTS = { pools: "pooling", tableau: "tableau", results: "results" };

// Events have no overview tab, so the bare event URL lands on the ongoing stage.
export default async function EventPage({ params }: EventPageProps) {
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
  // The Results tab only shows once the tableau has begun.
  const segment = stage === "results" && !hasTableauBegun(directElimination) ? SEGMENTS.tableau : SEGMENTS[stage];
  redirect(`/tournaments/${tournamentId}/events/${eventId}/${segment}`);
}
