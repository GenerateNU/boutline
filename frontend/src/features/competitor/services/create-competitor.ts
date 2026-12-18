import { apiRequest } from "@/services/api-request";
import type { Competitor } from "@/features/competitor/types/competitor";

export interface CompetitorCreateBody {
  eventId: string;
  firstName: string;
  lastName: string;
  team: string;
  primaryClub: string;
  gender: string;
  birthdate: string;
  division: string;
  rating: string;
  ratingYear?: number;
  memberNumber?: string;
}

export function createCompetitor(body: CompetitorCreateBody) {
  return apiRequest<Competitor>("/competitors", { method: "POST", body: JSON.stringify(body) });
}
