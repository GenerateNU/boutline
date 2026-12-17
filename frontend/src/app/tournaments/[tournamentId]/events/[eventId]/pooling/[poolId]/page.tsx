import { notFound } from "next/navigation";

import { readStringParam } from "@/lib/search-params";

import { getEvent } from "@/features/event/services/get-event";

import { getPool } from "@/features/pool/services/get-pool";

import { LivePool } from "@/features/pool/components/live-pool";

interface PoolPageProps
  extends PageProps<"/tournaments/[tournamentId]/events/[eventId]/pooling/[poolId]"> {}

export default async function PoolPage({ params, searchParams }: PoolPageProps) {
  const [{ tournamentId, eventId, poolId }, query] = await Promise.all([params, searchParams]);
  const [pool, event] = await Promise.all([getPool(poolId), getEvent(eventId)]);
  const eventPath = `/tournaments/${tournamentId}/events/${eventId}`;

  if (!pool || !event) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6 font-manrope">
      <LivePool
        initialPool={pool}
        poolingPath={`${eventPath}/pooling`}
        event={{ tournamentId, eventId }}
        eventName={event.name}
        initialBoutId={readStringParam(query, "bout")}
      />
    </div>
  );
}
