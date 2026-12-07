import { listCompetitors } from "@/features/competitor/services/listCompetitors";
import { TournamentEvent } from "@/features/event/types/event";
import { listEvents } from "@/features/event/services/listEvents";
import { byStartThenName } from "@/lib/event-schedule";
import { Competitor } from "@/types/competitor";

// The backend's maximum page size.
const PAGE_SIZE = 100;

const sameText = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;

// One competitor row per event, so match name, birthdate and gender.
export async function listFencerEvents(tournamentId: string, fencer: Competitor): Promise<TournamentEvent[]> {
  const { firstName, lastName, birthdate, gender } = fencer;
  // Two requests in parallel, however many events the fencer entered.
  const [{ data }, events] = await Promise.all([
    listCompetitors({ tournamentId, birthdate, gender }, PAGE_SIZE, 0),
    listEvents(tournamentId),
  ]);
  const entered = new Set(
    data
      .filter((entry) => sameText(entry.firstName, firstName) && sameText(entry.lastName, lastName))
      .map(({ eventId }) => eventId),
  );
  return events.filter(({ id }) => entered.has(id)).sort(byStartThenName);
}
