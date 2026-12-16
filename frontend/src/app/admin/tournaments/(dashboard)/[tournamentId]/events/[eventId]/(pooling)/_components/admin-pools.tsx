import { Section } from "@/components/primitives/section";
import { Text } from "@/components/primitives/text";
import { getPoolStageResults } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_services/get-pool-stage-results";
import { getCompetitors } from "@/features/competitor/services/getCompetitors";
import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";
import { EventStatusBadge } from "@/features/event/components/event-status-badge";
import { MAX_FENCERS_PER_POOL } from "@/features/pool/lib/pool-limits";
import { getEventPools } from "@/features/pool/services/get-event-pools";
import { EndPoolStageButton } from "@/features/pool-stage/components/end-pool-stage-button";
import { getEventPoolStage } from "@/features/pool-stage/services/get-event-pool-stage";
import { getTournament } from "@/features/tournament/services/getTournament";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";

import { DirectEliminationSection } from "../../_components/direct-elimination-section";
import { GenerateTableauButton } from "../../_components/generate-tableau-button";
import { getTableauDrawn } from "../../_services/get-tableau-drawn";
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
  const [poolStage, role, pools, tournament, competitors, directElimination] = await Promise.all([
    getEventPoolStage(eventId),
    getTournamentRole(tournamentId),
    getEventPools(eventId),
    getTournament(tournamentId),
    // Only the counts are read.
    getCompetitors(tournamentId, 1, 0, { eventId }),
    getEventDirectElimination(eventId),
  ]);
  // The layout lets referees in to look; the backend refuses them anyway, so this only hides buttons they can't use.
  const canManage = role === "admin";
  const editing = canManage && editRequested;
  const stageOpen = !poolStage || poolStage.status === "upcoming";
  const maxFencers = Math.min(poolStage?.max_competitor_per_pool ?? MAX_FENCERS_PER_POOL, MAX_FENCERS_PER_POOL);
  const nextNumber = pools.reduce((max, pool) => Math.max(max, pool.number), 0) + 1;
  const eventPath = `/admin/tournaments/${tournamentId}/events/${eventId}`;
  // The backend only accepts new pools in an active tournament whose pool stage hasn't started.
  const inactiveReason = tournament?.status !== "active" ? "Pools can be added once the tournament is active." : null;
  const stageStartedReason = stageOpen ? null : "Pools can only be added before the pool stage starts.";
  const addBlockedReason = inactiveReason ?? stageStartedReason;
  const stageEnded = poolStage?.status === "ended";
  const directEliminationUpcoming = !directElimination || directElimination.status === "upcoming";
  const drawable = canManage && stageEnded && directEliminationUpcoming;
  const [drawn, results] = drawable
    ? await Promise.all([directElimination ? getTableauDrawn(eventId) : false, getPoolStageResults(eventId)])
    : [true, null];

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        {canManage && poolStage?.status === "active" && <EndPoolStageButton poolStageId={poolStage.id} />}
        {!drawn && results && (
          <GenerateTableauButton
            eventId={eventId}
            directEliminationId={directElimination?.id ?? null}
            places={results.data.map((result) => result.place)}
          />
        )}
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
            {pools.length > 0 && (
              <EditModeLink editing={editing} path={eventPath} />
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
            poolsPath={`${eventPath}/pools`}
            tournamentId={tournamentId}
            eventId={eventId}
            maxFencers={maxFencers}
          />
        )}
      </div>

      <Section title="Pool stage">
        {poolStage ? (
          <EventStatusBadge status={poolStage.status} />
        ) : (
          <Text variant="muted">This event has no pool stage.</Text>
        )}
      </Section>

      {stageEnded && (
        <DirectEliminationSection
          tournamentId={tournamentId}
          eventId={eventId}
          canManage={canManage}
        />
      )}
    </div>
  );
}
