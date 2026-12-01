import { format, isValid, parse } from "date-fns";

const DATE_PARAM_FORMAT = "yyyy-MM-dd";

export function parseDateParam(value: string | null | undefined): Date | undefined {
  if (!value) {
    return undefined;
  }
  const date = parse(value, DATE_PARAM_FORMAT, new Date());
  return isValid(date) ? date : undefined;
}

export function formatDateParam(date: Date): string {
  return format(date, DATE_PARAM_FORMAT);
}

// A date param as display text, e.g. "Dec 5" for "MMM d"; undefined when it isn't a valid day.
export function formatDateLabel(value: string, pattern: string): string | undefined {
  const date = parseDateParam(value);
  return date && format(date, pattern);
}
