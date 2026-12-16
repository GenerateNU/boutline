import { listCompetitors } from "@/services/competitor/list-competitors";
import { getAllPages, PAGE_LIMIT } from "@/services/get-all-pages";
import type { Competitor } from "@/types/competitor";

export function listEventCompetitors(tournamentId: string, eventId: string): Promise<Competitor[]> {
  return getAllPages((offset) => listCompetitors({ tournamentId, eventId }, PAGE_LIMIT, offset));
}
