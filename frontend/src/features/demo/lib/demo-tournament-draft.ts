import { addDays } from "date-fns";

import { formatDateParam } from "@/features/tournament/lib/date-param";

import { DraftLocation, EventDraft, TournamentDraft } from "@/app/admin/tournaments/new/_types/tournament-draft";

export const DEMO_EVENT_NAME = "Men's Épée";

const START_TIME = "09:00";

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

export function demoEventFields(now = new Date()): Partial<EventDraft> {
  return {
    name: DEMO_EVENT_NAME,
    date: formatDateParam(addDays(now, 7)),
    time: START_TIME,
    weapon: "epee",
    genderMix: "male",
    ageCategory: "Senior",
    ratingLevel: "Open",
    qualifier: "No",
  };
}
