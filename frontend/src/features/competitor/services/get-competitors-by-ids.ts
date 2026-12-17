import { ApiError, apiRequest } from "@/services/api-request";
import type { Competitor, CompetitorListResult } from "@/features/competitor/types/competitor";

// In the order asked for; a missing id fails like a 404 on that competitor would.
export async function getCompetitorsByIds(ids: string[]): Promise<Competitor[]> {
  const { data } = await apiRequest<CompetitorListResult>(`/competitors?ids=${ids.join(",")}&limit=${ids.length}`);
  return ids.map((id) => {
    const competitor = data.find((candidate) => candidate.id === id);
    if (!competitor) {
      throw new ApiError("competitor not found", 404);
    }
    return competitor;
  });
}
