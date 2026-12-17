import { getEventPoolList } from "@/features/pool/services/get-event-pool-list";

import { PoolList } from "./pool-list";

interface PoolListSectionProps {
  tournamentId: string;
  eventId: string;
}

export async function PoolListSection({ tournamentId, eventId }: PoolListSectionProps) {
  return (
    <PoolList
      initial={await getEventPoolList(eventId)}
      poolingPath={`/tournaments/${tournamentId}/events/${eventId}/pooling`}
      event={{ tournamentId, eventId }}
    />
  );
}
