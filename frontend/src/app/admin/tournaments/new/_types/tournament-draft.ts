import { ImportedCompetitor } from "@/types/competitor-import";

export interface FencerDraft extends ImportedCompetitor {
  // Local React key and edit target; competitorId is the backend's id once saved.
  id: string;
  competitorId?: string;
  // Edited since it was last saved, so the next Save event PATCHes it.
  dirty?: boolean;
}

export interface EventDraft {
  // Local id; eventId is the backend's once the event is saved.
  id: string;
  eventId?: string;
  // Saved competitors dropped from the card, deleted on the next Save event.
  removedCompetitorIds?: string[];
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
  fencers: FencerDraft[];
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
