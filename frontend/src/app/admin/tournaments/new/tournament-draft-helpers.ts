import { normalizeGender } from "@/features/competitor/lib/normalize-gender";
import { CompetitorImportRow, ImportedCompetitor } from "@/types/competitor-import";

import { EventDraft, FencerDraft, TournamentDraft } from "./_types/tournament-draft";
import { EVENT_TYPE_VALUES } from "./tournament-request-helpers";

export const EVENT_TYPES = Object.keys(EVENT_TYPE_VALUES);
export const EVENT_FORMATS = ["Pool to Direct Elimination"];

function draftId() {
  return Math.random().toString(36).slice(2);
}

// A fencer added by hand. Unrated, as the parser reads a blank rating.
const BLANK_FENCER: ImportedCompetitor = {
  firstName: "",
  lastName: "",
  memberNumber: "",
  club: "",
  division: "",
  country: "",
  birthdate: "",
  gender: "",
  rating: "U",
  event: "",
};

export function newFencerDraft(competitor: ImportedCompetitor = BLANK_FENCER): FencerDraft {
  // The parser keeps the file's gender as written. Anything unrecognized becomes
  // blank, so the card asks for it instead of keeping a value the API would reject.
  const gender = normalizeGender(competitor.gender);
  return { ...competitor, gender, id: draftId() };
}

// What POST /competitors requires, so a fencer missing any of it would fail on submit.
const REQUIRED_FENCER_FIELDS = ["firstName", "lastName", "gender", "birthdate", "division"] as const;

export type RequiredFencerField = (typeof REQUIRED_FENCER_FIELDS)[number];

// Wording for a fencer card's "Missing …" line.
export const FENCER_FIELD_LABELS: Record<RequiredFencerField, string> = {
  firstName: "first name",
  lastName: "last name",
  gender: "gender",
  birthdate: "birth date",
  division: "division",
};

export function missingFencerFields(fencer: FencerDraft): RequiredFencerField[] {
  return REQUIRED_FENCER_FIELDS.filter((field) => fencer[field].trim() === "");
}

export function hasIncompleteFencers(event: EventDraft) {
  return event.fencers.some((fencer) => missingFencerFields(fencer).length > 0);
}

// Type and format have one option each today, so they start chosen.
export function newEventDraft(name = "", fencers: FencerDraft[] = []): EventDraft {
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
    fencers,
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

export function missingEventFields(event: EventDraft): RequiredEventField[] {
  return REQUIRED_EVENT_FIELDS.filter((field) => event[field].trim() === "");
}

// Type and format start chosen, so an event is blank when only those are set: added
// with Add Events but never filled in, never sent, and with no fencers.
export function isBlankEvent(event: EventDraft) {
  const untouched = missingEventFields(event).length === REQUIRED_EVENT_FIELDS.length - 2;
  return untouched && !event.eventId && event.fencers.length === 0;
}

// Split out because location is no longer a string: it is a picked object, and
// calling .trim() on it is exactly how a stale draft used to crash this form.
const REQUIRED_TOURNAMENT_TEXT_FIELDS = ["name", "city", "venue", "date", "time", "authority"] as const;

export type TournamentTextField = (typeof REQUIRED_TOURNAMENT_TEXT_FIELDS)[number];
export type RequiredTournamentField = TournamentTextField | "location";

export function missingTournamentFields(draft: TournamentDraft): RequiredTournamentField[] {
  const missing: RequiredTournamentField[] = REQUIRED_TOURNAMENT_TEXT_FIELDS.filter(
    (field) => draft[field].trim() === "",
  );
  if (draft.location === null) {
    missing.push("location");
  }

  return missing;
}

// Events are added one at a time from the Add Events page.
export const EMPTY_TOURNAMENT_DRAFT: TournamentDraft = {
  name: "",
  location: null,
  city: "",
  venue: "",
  date: "",
  time: "",
  authority: "",
  saved: false,
  events: [],
};

// Event names match ignoring case and surrounding spaces ("Y14 Foil " = "y14 foil").
function eventKey(name: string) {
  return name.trim().toLowerCase();
}

// Sorts an upload's valid rows into event cards by their Event column.
export function importFencers(events: EventDraft[], rows: CompetitorImportRow[]): EventDraft[] {
  // Group the rows by event, keeping the file's order. Invalid and duplicate rows
  // are left out; rows with no event form a group named "".
  const groups = new Map<string, { name: string; fencers: FencerDraft[] }>();
  for (const row of rows) {
    if (row.status !== "valid") {
      continue;
    }
    const key = eventKey(row.competitor.event);
    const group = groups.get(key) ?? { name: row.competitor.event.trim(), fencers: [] };
    group.fencers.push(newFencerDraft(row.competitor));
    groups.set(key, group);
  }

  // A card with the same name takes its group in place of its fencers, so a second
  // upload of the file doesn't double them. It reopens if it was saved, since the
  // new fencers haven't been reviewed.
  const matched = events.map((event) => {
    const group = groups.get(eventKey(event.name));
    if (!group) {
      return event;
    }
    groups.delete(eventKey(event.name));
    const replaced = event.fencers.flatMap((fencer) => (fencer.competitorId ? [fencer.competitorId] : []));
    const removedCompetitorIds = [...(event.removedCompetitorIds ?? []), ...replaced];
    return { ...event, fencers: group.fencers, removedCompetitorIds, saved: false };
  });

  // Leftover groups fill blank cards with no fencers yet, such as the untouched
  // first card, so it isn't left empty beside the new ones.
  const unmatched = [...groups.values()];
  const filled = matched.map((event) => {
    const isPlaceholder = event.name.trim() === "" && event.fencers.length === 0;
    const group = isPlaceholder ? unmatched.shift() : undefined;
    return group ? { ...event, name: group.name, fencers: group.fencers } : event;
  });

  // Whatever is still left gets a new card each.
  return [...filled, ...unmatched.map((group) => newEventDraft(group.name, group.fencers))];
}

// Drops a fencer from a card, remembering its saved competitor so Save event deletes it.
export function withoutFencer(event: EventDraft, fencerId: string): EventDraft {
  const removed = event.fencers.find((fencer) => fencer.id === fencerId);
  const removedIds = removed?.competitorId ? [removed.competitorId] : [];
  return {
    ...event,
    fencers: event.fencers.filter((fencer) => fencer.id !== fencerId),
    removedCompetitorIds: [...(event.removedCompetitorIds ?? []), ...removedIds],
  };
}

// What Save event still has to send for a card's fencers.
export function fencerChanges(event: EventDraft) {
  return {
    toDelete: event.removedCompetitorIds ?? [],
    toUpdate: event.fencers.filter((fencer) => fencer.competitorId && fencer.dirty),
    toCreate: event.fencers.filter((fencer) => !fencer.competitorId),
  };
}

// How many events an upload's valid rows fill, matching importFencers' grouping.
export function importedEventCount(rows: CompetitorImportRow[]) {
  return new Set(rows.filter((row) => row.status === "valid").map((row) => eventKey(row.competitor.event))).size;
}

// "C24" style: the letter plus the year's last two digits, or just "U".
export function formatRating({ rating, ratingYear }: ImportedCompetitor) {
  return `${rating}${ratingYear ? String(ratingYear).slice(-2) : ""}`;
}
