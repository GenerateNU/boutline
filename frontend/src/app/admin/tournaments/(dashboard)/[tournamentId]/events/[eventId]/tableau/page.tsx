import { Background } from "@/components/primitives/background";
import { Text } from "@/components/primitives/text";
import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";
import { getEventPoolStage } from "@/features/pool-stage/services/get-event-pool-stage";
import { getTournamentRole } from "@/features/tournament/services/get-tournament-role";

import { AdvanceToDeAction } from "@/features/direct-elimination/components/advance-to-de-action";
import { DirectEliminationSection } from "@/features/direct-elimination/components/direct-elimination-section";

export default async function TableauTab({
  params,
}: PageProps<"/admin/tournaments/[tournamentId]/events/[eventId]/tableau">) {
  const { tournamentId, eventId } = await params;
  const [poolStage, role, directElimination] = await Promise.all([
    getEventPoolStage(eventId),
    getTournamentRole(tournamentId),
    getEventDirectElimination(eventId),
  ]);
  // The layout lets referees in to look; the backend refuses them anyway, so this only hides buttons they can't use.
  const canManage = role === "admin";
  const open = poolStage?.status === "ended" || directElimination !== null;

  return (
    <div className="flex flex-col gap-4">
      <Background version={6} className="opacity-25" />
      {open ? (
        <>
          {canManage && <AdvanceToDeAction tournamentId={tournamentId} eventId={eventId} />}
          <DirectEliminationSection tournamentId={tournamentId} eventId={eventId} canManage={canManage} />
        </>
      ) : (
        <Text variant="muted">The tableau opens once the pool stage ends.</Text>
      )}
    </div>
  );
}
