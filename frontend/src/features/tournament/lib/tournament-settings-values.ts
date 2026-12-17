import type { TournamentUpdate } from "@/features/tournament/services/update-tournament";
import type { Tournament } from "@/features/tournament/types/tournament";
import { joinLocalStartTime, splitLocalStartTime } from "@/lib/start-time-fields";

export interface TournamentSettingsValues {
  name: string;
  location: string;
  venue: string;
  authority: string;
  date: Date | undefined;
  time: string;
}

export function valuesFrom(tournament: Tournament): TournamentSettingsValues {
  return {
    name: tournament.name,
    location: tournament.city ?? "",
    venue: tournament.venue ?? "",
    authority: tournament.sanctioning_authority ?? "",
    ...splitLocalStartTime(tournament.start_time),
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
    start_time: values.date && values.time ? joinLocalStartTime(values.date, values.time) : undefined,
    city: values.location.trim(),
    venue: values.venue.trim(),
    sanctioning_authority: values.authority,
  };
}
