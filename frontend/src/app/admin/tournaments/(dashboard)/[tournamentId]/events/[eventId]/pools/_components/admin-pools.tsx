import { Section } from "@/components/primitives/section";
import { Text } from "@/components/primitives/text";
import { getCompetitors } from "@/features/competitor/services/getCompetitors";
import { EventStatusBadge } from "@/features/event/components/event-status-badge";
import { MAX_FENCERS_PER_POOL } from "@/features/pool/lib/pool-limits";
import { getEventPools } from "@/features/pool/services/get-event-pools";
import { EndPoolStageButton } from "@/features/pool-stage/components/end-pool-stage-button";
import { StartPoolStageButton } from "@/features/pool-stage/components/start-pool-stage-button";
import { getEventPoolStage } from "@/features/pool-stage/services/get-event-pool-stage";
import { getTournament } from "@/features/tournament/services/getTournament";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";

import { AdvanceToDeAction } from "../../_components/advance-to-de-action";
import { EditModeLink } from "../../../../_components/edit-mode-link";
import { AddPoolSheet } from "./add-pool-sheet";
import { AdminPoolList } from "./admin-pool-list";
import { GeneratePoolsSheet } from "./generate-pools-sheet";

interface AdminPoolsProps {
  tournamentId: string;
  eventId: string;
  editRequested: boolean;
}

export async function AdminPools({ tournamentId, eventId, editRequested }: AdminPoolsProps) {
  const [poolStage, role, pools, tournament, competitors] = await Promise.all([
    getEventPoolStage(eventId),
    getTournamentRole(tournamentId),
    getEventPools(eventId),
    getTournament(tournamentId),
    // Only the counts are read.
    getCompetitors(tournamentId, 1, 0, { eventId }),
  ]);
  // The layout lets referees in to look; the backend refuses them anyway, so this only hides buttons they can't use.
  const canManage = role === "admin";
  const stageEnded = poolStage?.status === "ended";
  // An ended stage is final, so its pools are read-only.
  const editing = canManage && !stageEnded && editRequested;
  const stageOpen = !poolStage || poolStage.status === "upcoming";
  const maxFencers = Math.min(poolStage?.max_competitor_per_pool ?? MAX_FENCERS_PER_POOL, MAX_FENCERS_PER_POOL);
  const nextNumber = pools.reduce((max, pool) => Math.max(max, pool.number), 0) + 1;
  const poolsPath = `/admin/tournaments/${tournamentId}/events/${eventId}/pools`;
  // The backend only accepts new pools in an active tournament whose pool stage hasn't started.
  const inactiveReason = tournament?.status !== "active" ? "Pools can be added once the tournament is active." : null;
  const stageStartedReason = stageOpen ? null : "Pools can only be added before the pool stage starts.";
  const addBlockedReason = inactiveReason ?? stageStartedReason;

  return (
    <div className="flex flex-col gap-10">
      <Section title="Pool stage">
        {stageEnded && canManage && <AdvanceToDeAction tournamentId={tournamentId} eventId={eventId} />}
        {poolStage ? (
          <EventStatusBadge status={poolStage.status} />
        ) : (
          <Text variant="muted">This event has no pool stage.</Text>
        )}
        {canManage && poolStage?.status === "upcoming" && pools.length > 0 && (
          <StartPoolStageButton poolStageId={poolStage.id} />
        )}
        {canManage && poolStage?.status === "active" && <EndPoolStageButton poolStageId={poolStage.id} />}
        {canManage && (
          <div className="flex items-center gap-3">
            <AddPoolSheet
              tournamentId={tournamentId}
              eventId={eventId}
              poolStageId={poolStage?.id ?? null}
              maxFencers={maxFencers}
              nextNumber={nextNumber}
              excludedIds={pools.flatMap((pool) => pool.fencers.map((fencer) => fencer.competitor_id))}
              disabled={addBlockedReason !== null}
            />
            {pools.length === 0 && (
              <GeneratePoolsSheet
                eventId={eventId}
                poolStageId={poolStage?.id ?? null}
                checkedInCount={competitors.checkedIn}
                fencerCount={competitors.total}
                disabled={addBlockedReason !== null}
              />
            )}
            {pools.length > 0 && !stageEnded && (
              <EditModeLink editing={editing} path={poolsPath} />
            )}
          </div>
        )}
        {canManage && addBlockedReason && <Text variant="muted">{addBlockedReason}</Text>}
        {pools.length === 0 ? (
          <Text variant="muted">No pools yet.</Text>
        ) : (
          <AdminPoolList
            pools={pools}
            editing={editing}
            canProgress={canManage && !editing && poolStage?.status === "active"}
            poolsPath={poolsPath}
            tournamentId={tournamentId}
            eventId={eventId}
            maxFencers={maxFencers}
          />
        )}
      </Section>
    </div>
  );
}
