import { notFound } from "next/navigation";

import { getEvent } from "@/features/event/services/getEvent";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";
import { getPool } from "@/features/pool/services/get-pool";
import { optionalRequest } from "@/services/optional-request";

import { PoolBouts } from "./_components/pool-bouts";
import { PoolHeader } from "./_components/pool-header";

interface PoolPageProps
  extends PageProps<"/tournaments/[tournamentId]/events/[eventId]/pooling/[poolId]"> {}

export default async function PoolPage({ params }: PoolPageProps) {
  const { tournamentId, eventId, poolId } = await params;
  const [pool, role, event] = await Promise.all([
    getPool(poolId),
    optionalRequest(getTournamentRole(tournamentId)),
    getEvent(eventId),
  ]);
  const eventPath = `/tournaments/${tournamentId}/events/${eventId}`;

  if (!pool || !event) {
    notFound();
  }

  return (
    // Fitted on laptops so the pin ends at the right column rather than the screen edge.
    <div className="flex flex-col gap-6 font-manrope lg:w-fit">
      <PoolHeader
        pool={pool}
        poolingPath={`${eventPath}/pooling`}
        event={{ tournamentId, eventId }}
        eventName={event.name}
      />
      {/* Any staff role sees the referee link; the backend decides who may actually score. */}
      <PoolBouts
        pool={pool}
        fencersPath={`${eventPath}/fencers`}
        boutsPath={`${eventPath}/bout`}
        canReferee={role !== null}
      />
    </div>
  );
}
