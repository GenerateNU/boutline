import { fencerProfileBody } from "@/features/competitor/lib/fencer-profile-body";
import { normalizeGender } from "@/features/competitor/lib/normalize-gender";
import type { CompetitorCreateBody } from "@/features/competitor/services/createCompetitor";
import type { Competitor } from "@/types/competitor";
import type { ImportedCompetitor } from "@/types/competitor-import";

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

// Everything that would stop a draft from being saved, keyed by draft id.
export function fencerProblems(
  drafts: FencerDraft[],
  events: EventOption[],
  registered: Pick<Competitor, "eventId" | "memberNumber">[],
): Map<string, string[]> {
  const eventNames = new Map(events.map((event) => [event.id, event.name]));
  const registeredKeys = new Set(
    registered.flatMap(({ eventId, memberNumber }) =>
      memberNumber?.trim() ? [`${eventId}\n${memberNumber.trim()}`] : [],
    ),
  );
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

    // Duplicates are per event: one member number may enter two events, but only once each.
    const member = draft.memberNumber.trim();
    if (member && draft.eventId !== "") {
      const key = `${draft.eventId}\n${member}`;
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
