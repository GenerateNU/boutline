import { getEventPoolPage } from "../_services/get-event-pool-page";

import { PoolList } from "./pool-list";

interface PoolListSectionProps {
  tournamentId: string;
  eventId: string;
}

export async function PoolListSection({ tournamentId, eventId }: PoolListSectionProps) {
  return (
    <PoolList
      initial={await getEventPoolPage(eventId)}
      poolingPath={`/tournaments/${tournamentId}/events/${eventId}/pooling`}
      event={{ tournamentId, eventId }}
    />
  );
}
