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
  // What the field shows; a label cannot be recovered from coordinates.
  label: string;
  latitude: number;
  longitude: number;
  // The provider's locality, mapped to the tournament's own city at this boundary.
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
  // Events can only be saved once the tournament is.
  saved: boolean;
  events: EventDraft[];
}
