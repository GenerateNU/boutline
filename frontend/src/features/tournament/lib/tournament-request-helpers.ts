import { SANCTIONING_AUTHORITY_OPTIONS } from "@/features/tournament/lib/sanctioning-authorities";
import { TournamentVisibility } from "@/features/tournament/types/tournament";

import { DraftLocation, EventDraft, TournamentDraft } from "@/features/tournament/types/tournament-draft";
import { EventRequest, TournamentRequest } from "@/features/tournament/types/tournament-requests";

// The form keeps display labels; these map each label to what the API accepts.
// Weapon and gender mix come from the shared event options, which already hold API values.
export const AUTHORITY_VALUES: Record<string, string> = {
  None: "",
  ...Object.fromEntries(SANCTIONING_AUTHORITY_OPTIONS.map(({ label, value }) => [label, value])),
};
export const EVENT_TYPE_VALUES: Record<string, string> = { Individual: "individual" };
export const AGE_CATEGORY_VALUES: Record<string, string> = {
  Y8: "y8",
  Y10: "y10",
  Y12: "y12",
  Y14: "y14",
  Cadet: "cadet",
  Junior: "junior",
  Senior: "senior",
  Veteran: "veteran",
  Open: "open",
};
export const RATING_LEVEL_VALUES: Record<string, string> = {
  Open: "open",
  "B and under": "b_and_under",
  "C and under": "c_and_under",
  "D and under": "d_and_under",
  "E and under": "e_and_under",
  Unrated: "unrated",
};
export const QUALIFIER_VALUES: Record<string, boolean> = { No: false, Yes: true };

export const VISIBILITY_OPTIONS: { value: TournamentVisibility; label: string }[] = [
  { value: "private", label: "Private" },
  { value: "public", label: "Public" },
];

export const AUTHORITIES = Object.keys(AUTHORITY_VALUES);
export const AGE_CATEGORIES = Object.keys(AGE_CATEGORY_VALUES);
export const RATING_LEVELS = Object.keys(RATING_LEVEL_VALUES);
export const QUALIFIER_OPTIONS = Object.keys(QUALIFIER_VALUES);

// The date and time inputs are the admin's local wall clock; the API wants an instant.
export function localStartTime(date: string, time: string) {
  return new Date(`${date}T${time}`).toISOString();
}

// Replace type "location: DraftLocation | null" with "DraftLocation" once the draft has been checked
export type SavableTournamentDraft = Omit<TournamentDraft, "location"> & { location: DraftLocation };

export function tournamentRequest(draft: SavableTournamentDraft): TournamentRequest {
  return {
    name: draft.name.trim(),
    venue: draft.venue.trim(),
    start_time: localStartTime(draft.date, draft.time),
    sanctioning_authority: AUTHORITY_VALUES[draft.authority],
    visibility: draft.visibility,
    location: {
      latitude: draft.location.latitude,
      longitude: draft.location.longitude,
      ...(draft.location.city ? { city: draft.location.city } : {}),
      ...(draft.location.state_code ? { state_code: draft.location.state_code } : {}),
    },
  };
}

export function eventRequest(event: EventDraft): EventRequest {
  return {
    name: event.name.trim(),
    start_time: localStartTime(event.date, event.time),
    type: EVENT_TYPE_VALUES[event.type],
    weapon: event.weapon,
    gender: event.genderMix,
    age_category: AGE_CATEGORY_VALUES[event.ageCategory],
    rating_limit: RATING_LEVEL_VALUES[event.ratingLevel],
    qualifier: QUALIFIER_VALUES[event.qualifier],
  };
}
