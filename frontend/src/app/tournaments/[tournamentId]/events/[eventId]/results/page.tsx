import { notFound } from "next/navigation";

import { EndPoolStageButton } from "@/features/pool-stage/components/end-pool-stage-button";
import { getEvent } from "@/features/event/services/getEvent";
import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";
import { getEventPoolStage } from "@/features/pool-stage/services/get-event-pool-stage";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";
import { FinalRankings } from "./_components/final-rankings";
import { QualifyingView } from "./_components/qualifying-view";
import { ResultsEmptyState } from "./_components/results-empty-state";
import { ResultsSurface } from "./_components/results-surface";
import { getEventResults } from "./_services/get-event-results";
import { getPoolStageResults } from "./_services/get-pool-stage-results";
import { resultsViewState } from "./_services/results-view-state";

interface ResultsTabProps
  extends PageProps<"/tournaments/[tournamentId]/events/[eventId]/results"> {}

export default async function ResultsTab({ params }: ResultsTabProps) {
  const { tournamentId, eventId } = await params;

  const [role, poolStage, directElimination, event] = await Promise.all([
    getTournamentRole(tournamentId),
    getEventPoolStage(eventId),
    getEventDirectElimination(eventId),
    getEvent(eventId),
  ]);
  if (!event) {
    notFound();
  }

  const state = resultsViewState({
    poolStageStatus: poolStage?.status ?? null,
    directEliminationStatus: directElimination?.status ?? null,
    eventStatus: event.status,
  });

  if (state === "final") {
    const fencers = await getEventResults(eventId);
    return (
      <ResultsSurface>
        {fencers.length === 0 ? (
          <ResultsEmptyState />
        ) : (
          <FinalRankings fencers={fencers} tournamentId={tournamentId} eventId={eventId} />
        )}
      </ResultsSurface>
    );
  }

  if (state === "qualifying") {
    const fencers = await getPoolStageResults(eventId);
    return (
      <ResultsSurface fill>
        {fencers.length === 0 ? (
          <ResultsEmptyState />
        ) : (
          <QualifyingView fencers={fencers} eventName={event.name} eventStatus={event.status} />
        )}
      </ResultsSurface>
    );
  }

  // The backend refuses non-admins anyway; this only hides a button they can't use.
  const endPoolStage = role === "admin" && poolStage?.status === "active" && (
    <EndPoolStageButton
      poolStageId={poolStage.id}
      redirectTo={`/admin/tournaments/${tournamentId}/events/${eventId}`}
    />
  );

  return (
    <ResultsSurface>
      <ResultsEmptyState action={endPoolStage || undefined} />
    </ResultsSurface>
  );
}
