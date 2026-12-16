import { Tournament } from "@/features/tournament/types/tournament";

export interface TournamentTimeGroup {
  startTime: string | null;
  tournaments: Tournament[];
}

// Tournaments grouped by start time, earliest first, with unscheduled ones last.
// The API pages by creation date, so the groups are sorted here.
export function groupByStartTime(tournaments: Tournament[]): TournamentTimeGroup[] {
  const startOf = ({ start_time }: Tournament) => (start_time ? Date.parse(start_time) : Infinity);
  const sorted = [...tournaments].sort(
    (a, b) => startOf(a) - startOf(b) || a.name.localeCompare(b.name, "en"),
  );
  const groups = new Map<number, Tournament[]>();
  for (const tournament of sorted) {
    const key = startOf(tournament);
    groups.set(key, [...(groups.get(key) ?? []), tournament]);
  }
  return [...groups.values()].map((grouped) => ({
    startTime: grouped[0].start_time,
    tournaments: grouped,
  }));
}

// An unknown zone falls back to UTC, like dayRange.
function timeFormat(timeZone: string): Intl.DateTimeFormat {
  try {
    return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone });
  } catch (error) {
    if (!(error instanceof RangeError)) {
      throw error;
    }
    return timeFormat("UTC");
  }
}

// "9:00 AM" in the zone the day was picked in, since that zone decided which
// tournaments fall on the day.
export function formatStartTime(startTime: string, timeZone = "UTC"): string {
  return timeFormat(timeZone).format(new Date(startTime));
}
