import { listCompetitors } from "@/features/competitor/services/listCompetitors";
import { TournamentEvent } from "@/features/event/types/event";
import { byStartThenName } from "@/lib/event-schedule";
import { apiRequest } from "@/services/api-request";
import { Competitor } from "@/types/competitor";

// The backend's maximum page size.
const PAGE_SIZE = 100;

const sameText = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;

// One competitor row per event, so match name, birthdate and gender.
export async function listFencerEvents(tournamentId: string, fencer: Competitor): Promise<TournamentEvent[]> {
  const { firstName, lastName, birthdate, gender } = fencer;
  const { data } = await listCompetitors({ tournamentId, birthdate, gender }, PAGE_SIZE, 0);
  const entries = data.filter((entry) => sameText(entry.firstName, firstName) && sameText(entry.lastName, lastName));
  const events = await Promise.all(
    entries.map(({ eventId }) => apiRequest<TournamentEvent>(`/events/${encodeURIComponent(eventId)}`)),
  );
  return events.sort(byStartThenName);
}
