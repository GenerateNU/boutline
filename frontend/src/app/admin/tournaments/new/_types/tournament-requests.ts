import { TournamentVisibility } from "@/features/tournament/types/tournament";

export interface TournamentRequest {
  name: string;
  city: string;
  venue: string;
  start_time: string;
  sanctioning_authority: string;
  visibility: TournamentVisibility;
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
