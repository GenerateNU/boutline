import { apiRequest } from "@/services/api-request";
import type { Competitor } from "@/features/competitor/types/competitor";

export interface CompetitorUpdateBody {
  firstName?: string;
  lastName?: string;
  team?: string;
  primaryClub?: string;
  rating?: string;
  gender?: string;
  birthdate?: string;
  division?: string;
  checkedIn?: boolean;
}

export function updateCompetitor(id: string, body: CompetitorUpdateBody) {
  return apiRequest<Competitor>(`/competitors/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}
