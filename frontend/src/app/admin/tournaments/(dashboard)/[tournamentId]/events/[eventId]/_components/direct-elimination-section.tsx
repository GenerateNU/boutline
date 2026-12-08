import { getTableau } from "@/app/tournaments/[tournamentId]/events/[eventId]/_services/tableau";
import { getPoolStageResults } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_services/get-pool-stage-results";
import { Section } from "@/components/primitives/section";
import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";
import { EventStatusBadge } from "@/features/event/components/event-status-badge";

import { AdminTableauBoutList } from "./admin-tableau-bout-list";
import { CreateDirectEliminationButton } from "./create-direct-elimination-button";
import { GenerateTableauForm } from "./generate-tableau-form";

interface DirectEliminationSectionProps {
  tournamentId: string;
  eventId: string;
  canManage: boolean;
}

async function DirectEliminationSection({
  tournamentId,
  eventId,
  canManage,
}: DirectEliminationSectionProps) {
  const directElimination = await getEventDirectElimination(eventId);

  if (!directElimination) {
    return (
      <Section title="Direct elimination">
        {canManage ? (
          <CreateDirectEliminationButton eventId={eventId} />
        ) : (
          <p className="text-sm text-neutral-secondary">No direct elimination yet.</p>
        )}
      </Section>
    );
  }

  // Fetched only once a DE exists, so a tableau failure can't hide Create Direct Elimination.
  const tableau = await getTableau(eventId);
  const drawn = tableau.rounds.length > 0;
  const canDraw = canManage && !drawn && directElimination.status === "upcoming";
  const results = canDraw ? (await getPoolStageResults(eventId)).data : [];

  return (
    <Section title="Direct elimination">
      <EventStatusBadge status={directElimination.status} />
      {drawn && (
        <AdminTableauBoutList
          rounds={tableau.rounds}
          refereeBasePath={`/tournaments/${tournamentId}/events/${eventId}/bout`}
        />
      )}
      {!canManage && !drawn && (
        <p className="text-sm text-neutral-secondary">Waiting for an admin to draw the tableau.</p>
      )}
      {canDraw && (
        <GenerateTableauForm
          tournamentId={tournamentId}
          eventId={eventId}
          directEliminationId={directElimination.id}
          places={results.map((result) => result.place)}
        />
      )}
    </Section>
  );
}

export { DirectEliminationSection };
