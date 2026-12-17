import { fencerProfileBody } from "@/features/competitor/lib/fencer-profile-body";
import { normalizeGender } from "@/features/competitor/lib/normalize-gender";
import type { CompetitorCreateBody } from "@/features/competitor/services/create-competitor";
import type { Competitor } from "@/features/competitor/types/competitor";
import type { ImportedCompetitor } from "@/features/competitor/types/competitor-import";

export interface EventOption {
  id: string;
  name: string;
}

export interface FencerDraft extends ImportedCompetitor {
  id: string;
  // "" when the Event column named none of the events.
  eventId: string;
  // Why its last POST failed.
  error?: string;
}

// What POST /competitors requires, in the order a problem lists them.
const REQUIRED_FENCER_FIELDS = ["firstName", "lastName", "gender", "birthdate", "division"] as const;

export type RequiredFencerField = (typeof REQUIRED_FENCER_FIELDS)[number];

const FENCER_FIELD_LABELS: Record<RequiredFencerField, string> = {
  firstName: "first name",
  lastName: "last name",
  gender: "gender",
  birthdate: "birth date",
  division: "division",
};

export function newFencerDraft(competitor: ImportedCompetitor, eventId: string): FencerDraft {
  return { ...competitor, gender: normalizeGender(competitor.gender), id: Math.random().toString(36).slice(2), eventId };
}

function eventKey(name: string) {
  return name.trim().toLowerCase();
}

export function matchEventId(events: EventOption[], name: string): string {
  return events.find((event) => eventKey(event.name) === eventKey(name))?.id ?? "";
}

export function missingFencerFields(draft: FencerDraft): RequiredFencerField[] {
  return REQUIRED_FENCER_FIELDS.filter((field) => draft[field].trim() === "");
}

type FencerIdentity = Pick<Competitor, "eventId" | "firstName" | "lastName" | "birthdate"> & {
  memberNumber?: string | null;
};

// Without a member number, the same name and birth date in one event is taken to be the same fencer.
function fencerKey({ eventId, memberNumber, firstName, lastName, birthdate }: FencerIdentity) {
  const member = memberNumber?.trim();
  if (member) {
    return `${eventId}\n${member}`;
  }
  return `${eventId}\n${firstName.trim().toLowerCase()}\n${lastName.trim().toLowerCase()}\n${birthdate}`;
}

// Everything that would stop a draft from being saved, keyed by draft id.
// With a fixed event, a non-blank Event column must name it, so a file for another event isn't added here.
export function fencerProblems(
  drafts: FencerDraft[],
  events: EventOption[],
  registered: FencerIdentity[],
  fixedEvent?: EventOption,
): Map<string, string[]> {
  const eventNames = new Map(events.map((event) => [event.id, event.name]));
  const registeredKeys = new Set(registered.map(fencerKey));
  const seenKeys = new Set<string>();
  const problems = new Map<string, string[]>();

  for (const draft of drafts) {
    const messages: string[] = [];
    const missing = missingFencerFields(draft);
    if (missing.length > 0) {
      messages.push(`Missing ${missing.map((field) => FENCER_FIELD_LABELS[field]).join(", ")}`);
    }

    if (draft.eventId === "") {
      messages.push(draft.event.trim() === "" ? "Missing event" : `No event named “${draft.event.trim()}”`);
    }

    const isListedForOtherEvent =
      fixedEvent !== undefined && draft.event.trim() !== "" && eventKey(draft.event) !== eventKey(fixedEvent.name);
    if (isListedForOtherEvent) {
      messages.push(`Listed for “${draft.event.trim()}”, not ${fixedEvent.name}`);
    }

    // Duplicates are per event: one fencer may enter two events, but only once each.
    if (draft.eventId !== "") {
      const key = fencerKey(draft);
      const eventName = eventNames.get(draft.eventId) ?? "";
      if (registeredKeys.has(key)) {
        messages.push(`Already in ${eventName}`);
      }
      if (seenKeys.has(key)) {
        messages.push(`Listed twice for ${eventName}`);
      }
      seenKeys.add(key);
    }

    if (messages.length > 0) {
      problems.set(draft.id, messages);
    }
  }
  return problems;
}

export function fencerCreateBody(draft: FencerDraft): CompetitorCreateBody {
  return {
    eventId: draft.eventId,
    ...fencerProfileBody(draft),
    gender: draft.gender,
    birthdate: draft.birthdate,
    division: draft.division.trim(),
    rating: draft.rating || "U",
    // The draft holds the CSV's four-digit year; the API keeps two digits.
    ratingYear: draft.ratingYear === undefined ? undefined : draft.ratingYear % 100,
    memberNumber: draft.memberNumber.trim(),
  };
}
