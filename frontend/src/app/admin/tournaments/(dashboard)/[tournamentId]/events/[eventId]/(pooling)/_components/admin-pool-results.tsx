import { Text } from "@/components/primitives/text";
import { PoolStageResults } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_components/pool-stage-results";
import { getPoolStageResults } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_services/get-pool-stage-results";
import { getEventPools } from "@/features/pool/services/get-event-pools";
import { getEventPoolStage } from "@/features/pool-stage/services/get-event-pool-stage";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";

import { getEventDirectElimination } from "../../_services/get-event-direct-elimination";
import { ConfirmPoolResultsButton } from "./confirm-pool-results-button";

interface AdminPoolResultsProps {
  tournamentId: string;
  eventId: string;
}

// The public Pool Results view, plus Confirm Pool Results for admins. Results are corrected
// bout by bout on the pool pages, so there is no edit mode here.
export async function AdminPoolResults({ tournamentId, eventId }: AdminPoolResultsProps) {
  const [results, poolStage, role, pools, directElimination] = await Promise.all([
    getPoolStageResults(eventId),
    getEventPoolStage(eventId),
    getTournamentRole(tournamentId),
    getEventPools(eventId),
    getEventDirectElimination(eventId),
  ]);
  const boutsDone =
    pools.length > 0 && pools.every((pool) => pool.bouts.length > 0 && pool.bouts.every((bout) => bout.status === "ended"));

  let actions: React.ReactNode = null;
  if (role === "admin" && poolStage) {
    actions =
      poolStage.status === "ended" ? (
        <Text variant="muted">Pool results confirmed.</Text>
      ) : (
        <div className="flex flex-col gap-2">
          <ConfirmPoolResultsButton
            tournamentId={tournamentId}
            eventId={eventId}
            poolStage={{ id: poolStage.id, status: poolStage.status }}
            pools={pools.map(({ id, started_at, completed_at }) => ({ id, started_at, completed_at }))}
            directEliminationId={directElimination?.id ?? null}
            disabled={!boutsDone}
          />
          {!boutsDone && <Text variant="muted">Pool results can be confirmed once every bout has ended.</Text>}
        </div>
      );
  }

  return <PoolStageResults results={results} eventId={eventId} actions={actions} />;
}
