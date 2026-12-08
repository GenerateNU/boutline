import { addDays } from "date-fns";

import { formatDateParam } from "@/features/tournament/lib/date-param";

import { newEventDraft } from "@/app/admin/tournaments/new/tournament-draft-helpers";
import { DraftLocation, EventDraft, TournamentDraft } from "@/app/admin/tournaments/new/_types/tournament-draft";

export const DEMO_EVENT_NAME = "Men's Épée";

const START_TIME = "09:00";

// How many events Autofill adds on the creation form; the rest are for Add Event.
export const CREATION_EVENT_COUNT = 2;

export const DEMO_LOCATION: DraftLocation = {
  label: "Boston, MA",
  latitude: 42.3601,
  longitude: -71.0589,
  city: "Boston",
  state_code: "MA",
};

type TournamentFields = Pick<TournamentDraft, "name" | "venue" | "date" | "time" | "authority">;

export function demoTournamentFields(now = new Date()): TournamentFields {
  return {
    name: "Boutline Demo Open",
    venue: "Cabot Center",
    date: formatDateParam(addDays(now, 7)),
    time: START_TIME,
    authority: "None",
  };
}

interface DemoEvent {
  name: string;
  time: string;
  weapon: string;
}

export const DEMO_EVENTS: DemoEvent[] = [
  { name: DEMO_EVENT_NAME, time: "09:00", weapon: "epee" },
  { name: "Men's Foil", time: "13:00", weapon: "foil" },
  { name: "Men's Sabre", time: "15:00", weapon: "sabre" },
];

// The first demo event whose name isn't taken, or the first when all are.
export function demoEventFields(takenNames: string[] = [], now = new Date()): Partial<EventDraft> {
  const event = DEMO_EVENTS.find(({ name }) => !takenNames.includes(name)) ?? DEMO_EVENTS[0];
  return {
    name: event.name,
    date: formatDateParam(addDays(now, 7)),
    time: event.time,
    weapon: event.weapon,
    genderMix: "male",
    ageCategory: "Senior",
    ratingLevel: "Open",
    qualifier: "No",
  };
}

// Overwrites the tournament fields, keeps the saved tournament, and only adds events it lacks.
export function withDemoDraft(draft: TournamentDraft, now = new Date()): TournamentDraft {
  const events = [...draft.events];
  for (const { name } of DEMO_EVENTS.slice(0, CREATION_EVENT_COUNT)) {
    if (!events.some((event) => event.name === name)) {
      events.push({ ...newEventDraft(), ...demoEventFields(events.map((event) => event.name), now) });
    }
  }
  return {
    ...draft,
    ...demoTournamentFields(now),
    location: DEMO_LOCATION,
    visibility: "private",
    saved: false,
    demoFencers: true,
    events,
  };
}
