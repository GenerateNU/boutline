export type TournamentVisibility = "private" | "public";
export type TournamentStatus = "pending" | "active" | "ended";
export type TournamentRole = "admin" | "referee";

export interface Tournament {
  id: string;
  name: string;
  visibility: TournamentVisibility;
  code: string;
  status: TournamentStatus;
  created_by: string;
  start_time: string | null;
  city: string | null;
  country: string | null;
  venue: string | null;
  // From the location picker. city is the organiser's own label and may
  // deliberately differ from locality.
  latitude: number | null;
  longitude: number | null;
  locality: string | null;
  state_code: string | null;
  sanctioning_authority: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  // The signed-in caller's role; null when signed out or not staff.
  role: TournamentRole | null;
}

export interface TournamentListFilters {
  query?: string;
  status?: TournamentStatus;
  visibility?: TournamentVisibility;
  date?: string;
  timeZone?: string;
  club?: string;
  country?: string;
  state?: string;
  // "latitude,longitude" to measure a radius from.
  near?: string;
  radiusMi?: number;
  // Only tournaments the caller created or is staff in. Sent as `mine=true`,
  // which the API refuses without a session token.
  mine?: boolean;
}

export interface TournamentListResult {
  data: Tournament[];
  total: number;
  limit: number;
  offset: number;
}

export interface TournamentRoleResponse {
  role: TournamentRole | null;
}
