import { Text } from "@/components/primitives/text";
import { PoolStageResults } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_components/pool-stage-results";
import { getPoolStageResults } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_services/get-pool-stage-results";
import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";
import { getEventPools } from "@/features/pool/services/get-event-pools";
import { getEventPoolStage } from "@/features/pool-stage/services/get-event-pool-stage";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";

import { GenerateTableauForm } from "../../_components/generate-tableau-form";
import { getTableauDrawn } from "../../_services/get-tableau-drawn";
import { ConfirmPoolResultsButton } from "./confirm-pool-results-button";

interface AdminPoolResultsProps {
  tournamentId: string;
  eventId: string;
}

// The public Pool Results view, plus Confirm Pool Results and the tableau draw for admins.
// Results are corrected bout by bout on the pool pages, so there is no edit mode here.
export async function AdminPoolResults({ tournamentId, eventId }: AdminPoolResultsProps) {
  const [poolStage, role, pools, directElimination] = await Promise.all([
    getEventPoolStage(eventId),
    getTournamentRole(tournamentId),
    getEventPools(eventId),
    getEventDirectElimination(eventId),
  ]);
  // Ranked after the pools, so it counts every bout they saw ended.
  const [results, drawn] = await Promise.all([
    getPoolStageResults(eventId),
    directElimination ? getTableauDrawn(eventId) : false,
  ]);
  const places = results.map((result) => result.place);
  const directEliminationId = directElimination?.id ?? null;
  const stagePools = pools.filter((pool) => pool.pool_stage_id === poolStage?.id);
  const boutsDone =
    stagePools.length > 0 &&
    stagePools.every((pool) => pool.bouts.length > 0 && pool.bouts.every((bout) => bout.status === "ended"));
  const canManage = role === "admin" && poolStage !== null;
  const confirmed = poolStage?.status === "ended";
  const canDraw = canManage && confirmed && !drawn && (!directElimination || directElimination.status === "upcoming");

  let actions: React.ReactNode = null;
  if (canManage && confirmed) {
    actions = (
      <div className="flex flex-col gap-4">
        {canDraw && (
          <GenerateTableauForm
            tournamentId={tournamentId}
            eventId={eventId}
            directEliminationId={directEliminationId}
            places={places}
          />
        )}
        <Text variant="muted">Pool results confirmed.</Text>
      </div>
    );
  } else if (canManage) {
    actions = (
      <div className="flex flex-col gap-2">
        <ConfirmPoolResultsButton
          tournamentId={tournamentId}
          eventId={eventId}
          poolStageId={poolStage.id}
          directEliminationId={directEliminationId}
          places={places}
          disabled={!boutsDone}
        />
        {!boutsDone && <Text variant="muted">Pool results can be confirmed once every bout has ended.</Text>}
      </div>
    );
  }

  return <PoolStageResults results={results} eventId={eventId} actions={actions} />;
}
