import { listCompetitors } from "@/features/competitor/services/list-competitors";
import { getAllPages, PAGE_LIMIT } from "@/services/get-all-pages";
import type { Competitor } from "@/features/competitor/types/competitor";

export function listEventCompetitors(tournamentId: string, eventId: string): Promise<Competitor[]> {
  return getAllPages((offset) => listCompetitors({ tournamentId, eventId }, PAGE_LIMIT, offset));
}
