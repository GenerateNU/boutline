import { getTableau } from "@/app/tournaments/[tournamentId]/events/[eventId]/_services/tableau";
import { getPoolStageResults } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_services/get-pool-stage-results";
import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";

import { GenerateTableauButton } from "./generate-tableau-button";

interface AdvanceToDeActionProps {
  tournamentId: string;
  eventId: string;
}

// Mounted only once the pool stage ends; the DE and tableau fetches are memoized with DirectEliminationSection's.
export async function AdvanceToDeAction({ tournamentId, eventId }: AdvanceToDeActionProps) {
  const directElimination = await getEventDirectElimination(eventId);
  if (directElimination && directElimination.status !== "upcoming") {
    return null;
  }

  const [drawn, results] = await Promise.all([
    directElimination ? getTableau(eventId).then((tableau) => tableau.rounds.length > 0) : false,
    getPoolStageResults(eventId),
  ]);
  if (drawn) {
    return null;
  }

  return (
    <GenerateTableauButton
      tournamentId={tournamentId}
      eventId={eventId}
      directEliminationId={directElimination?.id ?? null}
      places={results.data.map((result) => result.place)}
    />
  );
}
