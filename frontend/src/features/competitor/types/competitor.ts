import type { ListResponse } from "@/types/list-response";

export interface Competitor {
  id: string;
  eventId: string;
  // Absent for a competitor not entered in a tournament yet.
  tournamentId?: string;
  firstName: string;
  lastName: string;
  rating: string;
  ratingYear: number | null;
  team: string;
  checkedInAt: string | null;
  gender: string;
  birthdate: string;
  division: string;
  memberNumber?: string | null;
}

export interface CompetitorBatchResult {
  succeeded: string[];
  failed: { id: string; message: string }[];
}

export interface Team {
  name: string;
  competitorCount: number;
}

export interface CompetitorListResult extends ListResponse<Competitor> {
  // How many of the matching rows are checked in, across every page.
  checkedIn: number;
}

export type TeamListResult = ListResponse<Team>;
