import { TournamentVisibility } from "@/features/tournament/types/tournament";

export interface TournamentLocationRequest {
  latitude: number;
  longitude: number;
  city?: string;
  state_code?: string;
}

export interface TournamentRequest {
  name: string;
  venue: string;
  start_time: string;
  sanctioning_authority: string;
  visibility: TournamentVisibility;
  location: TournamentLocationRequest;
}

export interface EventRequest {
  name: string;
  start_time: string;
  type: string;
  weapon: string;
  gender: string;
  age_category: string;
  rating_limit: string;
  qualifier: boolean;
}

export interface CreateEventRequest extends EventRequest {
  tournament_id: string;
}

export interface CreatedResource {
  id: string;
}
