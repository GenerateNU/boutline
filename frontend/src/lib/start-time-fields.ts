import { format, parse, startOfDay } from "date-fns";

// A date field and an "HH:mm" time field, split from or joined into an ISO instant.
// Events treat the fields as the UTC wall clock, like the event-schedule formatters;
// tournaments treat them as the admin's local wall clock, like the creation form.

export interface StartTimeFields {
  date: Date | undefined;
  time: string;
}

const EMPTY: StartTimeFields = { date: undefined, time: "" };

export function splitUtcStartTime(startTime: string | null): StartTimeFields {
  if (!startTime) {
    return EMPTY;
  }
  const instant = new Date(startTime);
  const hours = String(instant.getUTCHours()).padStart(2, "0");
  const minutes = String(instant.getUTCMinutes()).padStart(2, "0");
  return {
    date: new Date(instant.getUTCFullYear(), instant.getUTCMonth(), instant.getUTCDate()),
    time: `${hours}:${minutes}`,
  };
}

export function joinUtcStartTime(date: Date, time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes),
  ).toISOString();
}

export function splitLocalStartTime(startTime: string | null): StartTimeFields {
  if (!startTime) {
    return EMPTY;
  }
  const instant = new Date(startTime);
  return { date: startOfDay(instant), time: format(instant, "HH:mm") };
}

export function joinLocalStartTime(date: Date, time: string): string {
  return parse(time, "HH:mm", date).toISOString();
}
