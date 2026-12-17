import { getTableau } from "@/features/tableau/services/get-tableau";
import { Section } from "@/components/primitives/section";
import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";
import { EventStatusBadge } from "@/features/event/components/event-status-badge";

import { AdminTableauBoutList } from "@/features/tableau/components/admin-tableau-bout-list";
import { CreateDirectEliminationButton } from "./create-direct-elimination-button";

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
    </Section>
  );
}

export { DirectEliminationSection };
