import { formatDateParam, parseDateParam } from "@/features/tournament/lib/date-param";

export function parseBirthdateFilter(value: string): string | undefined {
  const date = parseDateParam(value);
  return date && date <= new Date() ? formatDateParam(date) : undefined;
}
