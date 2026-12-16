import type { TournamentRole } from "@/types/tournament";

export type RefereeStatus = "available" | "scheduled" | "occupied";

// In filter order, with the labels the filter and its chips show.
export const REFEREE_STATUS_OPTIONS: { value: RefereeStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "scheduled", label: "Scheduled" },
  { value: "occupied", label: "Occupied" },
];

export interface RefereeAssignmentFencer {
  competitor_id: string;
  first_name: string;
  last_name: string;
  club: string | null;
  score: number | null;
}

export interface RefereeAssignment {
  bout_id: string;
  bout_status: "upcoming" | "active";
  event_id: string;
  event_name: string;
  pool_id: string | null;
  pool_number: number | null;
  // They referee the whole pool, so unassigning them clears the pool rather than this bout.
  pool_referee: boolean;
  round_size: number | null;
  bout_number: number;
  bout_count: number;
  strip: string | null;
  start_time: string | null;
  fencers: RefereeAssignmentFencer[];
}

export interface RefereeResponse {
  user_id: string;
  tournament_id: string;
  role: TournamentRole;
  first_name: string;
  last_name: string;
  status: RefereeStatus;
  assignment: RefereeAssignment | null;
  // Only sent to the tournament's admins.
  email?: string;
  created_at: string;
  updated_at: string;
}

// What the Referees tab narrows the roster by; unset ones are left out of the request.
export interface RefereeFilters {
  query?: string;
  email?: string;
  status?: RefereeStatus;
  // Ids of an event, a pool and a bout.
  event?: string;
  pool?: string;
  bout?: string;
}

export interface AssignmentTarget {
  eventId: string;
  poolId: string;
  boutId: string;
}
