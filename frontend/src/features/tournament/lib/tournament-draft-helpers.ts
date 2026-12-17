
import { EventDraft, TournamentDraft } from "@/features/tournament/types/tournament-draft";
import { EVENT_TYPE_VALUES } from "./tournament-request-helpers";

export const EVENT_TYPES = Object.keys(EVENT_TYPE_VALUES);
export const EVENT_FORMATS = ["Pool to Direct Elimination"];

function draftId() {
  return Math.random().toString(36).slice(2);
}

// Type and format have one option each today, so they start chosen.
export function newEventDraft(name = ""): EventDraft {
  return {
    id: draftId(),
    name,
    type: EVENT_TYPES[0],
    date: "",
    time: "",
    weapon: "",
    genderMix: "",
    ageCategory: "",
    ratingLevel: "",
    format: EVENT_FORMATS[0],
    qualifier: "",
    saved: false,
  };
}

// A card is called by its event's name, or by its position until it has one.
export function eventTitle(event: EventDraft, index: number) {
  return event.name.trim() || `Event ${index + 1}`;
}

// Every field on an event card is required.
const REQUIRED_EVENT_FIELDS = [
  "name",
  "type",
  "date",
  "time",
  "weapon",
  "genderMix",
  "ageCategory",
  "ratingLevel",
  "format",
  "qualifier",
] as const;

export type RequiredEventField = (typeof REQUIRED_EVENT_FIELDS)[number];

export const EVENT_FIELD_LABELS: Record<RequiredEventField, string> = {
  name: "Event name",
  type: "Type of event",
  date: "Date",
  time: "Time",
  weapon: "Weapon",
  genderMix: "Gender Mix",
  ageCategory: "Age Category",
  ratingLevel: "Rating Level",
  format: "Event Format",
  qualifier: "Qualifier",
};

export function missingEventFields(event: EventDraft): RequiredEventField[] {
  return REQUIRED_EVENT_FIELDS.filter((field) => event[field].trim() === "");
}

// Type and format start chosen, so an event is blank when only those are set: added
// with Add Events but never filled in, never sent.
export function isBlankEvent(event: EventDraft) {
  const untouched = missingEventFields(event).length === REQUIRED_EVENT_FIELDS.length - 2;
  return untouched && !event.eventId;
}

const REQUIRED_TOURNAMENT_TEXT_FIELDS = ["name", "venue", "date", "time", "authority"] as const;

export type RequiredTournamentTextField = (typeof REQUIRED_TOURNAMENT_TEXT_FIELDS)[number];

export type RequiredTournamentField = RequiredTournamentTextField | "location";

export function missingTournamentFields(draft: TournamentDraft): RequiredTournamentField[] {
  const missingText = REQUIRED_TOURNAMENT_TEXT_FIELDS.filter((field) => draft[field].trim() === "");
  return draft.location === null ? [...missingText, "location"] : missingText;
}

// Events are added one at a time from the Add Events page.
export const EMPTY_TOURNAMENT_DRAFT: TournamentDraft = {
  name: "",
  location: null,
  venue: "",
  date: "",
  time: "",
  authority: "",
  visibility: "private",
  saved: false,
  demoFencers: false,
  events: [],
};
