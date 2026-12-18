import { TournamentVisibility } from "@/features/tournament/types/tournament";

export interface EventDraft {
  // Local id; eventId is the backend's once the event is saved.
  id: string;
  eventId?: string;
  name: string;
  type: string;
  date: string;
  time: string;
  weapon: string;
  genderMix: string;
  ageCategory: string;
  ratingLevel: string;
  format: string;
  qualifier: string;
  // Saved cards collapse to a summary until the admin edits them again.
  saved: boolean;
}

export interface DraftLocation {
  label: string;
  latitude: number;
  longitude: number;
  city: string;
  state_code: string;
}

export interface TournamentDraft {
  tournamentId?: string;
  name: string;
  location: DraftLocation | null;
  venue: string;
  date: string;
  time: string;
  authority: string;
  visibility: TournamentVisibility;
  // Events can only be saved once the tournament is.
  saved: boolean;
  // Register the demo fencers in every event once the tournament is created.
  demoFencers: boolean;
  events: EventDraft[];
}
