import { serverRequest } from "@/services/server-request";
import { CompetitorListResult } from "@/features/competitor/types/competitor";

import type { CompetitorFilters } from "./list-competitors";

export function getCompetitors(
  tournamentId: string,
  limit: number,
  offset: number,
  { eventId, query, team, exactTeam, rating, gender, birthdate, division, checkedIn, weapon, ageCategory }: CompetitorFilters = {},
): Promise<CompetitorListResult> {
  return serverRequest<CompetitorListResult>("/competitors", {
    params: {
      tournament_id: tournamentId,
      limit,
      offset,
      eventId,
      q: query,
      team,
      exactTeam,
      rating,
      gender,
      birthdate,
      division,
      checkedIn,
      weapon,
      ageCategory,
    },
  });
}
