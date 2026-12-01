import { format, parse, startOfDay } from "date-fns";

import type { TournamentUpdate } from "@/features/tournament/services/updateTournament";
import type { Tournament } from "@/features/tournament/types/tournament";

export interface TournamentSettingsValues {
  name: string;
  location: string;
  venue: string;
  authority: string;
  date: Date | undefined;
  time: string;
}

// Like the creation form, the date and time are the admin's local wall clock.
function splitStartTime(startTime: string | null) {
  if (!startTime) {
    return { date: undefined, time: "" };
  }
  const instant = new Date(startTime);
  return { date: startOfDay(instant), time: format(instant, "HH:mm") };
}

export function valuesFrom(tournament: Tournament): TournamentSettingsValues {
  return {
    name: tournament.name,
    location: tournament.city ?? "",
    venue: tournament.venue ?? "",
    authority: tournament.sanctioning_authority ?? "",
    ...splitStartTime(tournament.start_time),
  };
}

export function problemWith(values: TournamentSettingsValues) {
  if (!values.name.trim()) {
    return "Enter a tournament name";
  }
  if (Boolean(values.date) !== Boolean(values.time)) {
    return "Pick both a date and a time";
  }
  return undefined;
}

export function updateFrom(values: TournamentSettingsValues): TournamentUpdate {
  return {
    name: values.name.trim(),
    start_time: values.date && values.time ? parse(values.time, "HH:mm", values.date).toISOString() : undefined,
    city: values.location.trim(),
    venue: values.venue.trim(),
    sanctioning_authority: values.authority,
  };
}
