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
      poolsPath={`/tournaments/${tournamentId}/events/${eventId}/pools`}
      event={{ tournamentId, eventId }}
    />
  );
}
