import { AGE_LABELS, WEAPON_LABELS } from "@/features/event/lib/event-filters";
import { formatDateParam, parseDateParam } from "@/features/tournament/lib/date-param";
import { readStringParam, type SearchParams } from "@/lib/search-params";

interface FilterOption {
  value: string;
  label: string;
}

const MAX_CLUB_LENGTH = 120;
export const FENCER_PAGE_SIZE = 20;

export const RATING_OPTIONS: FilterOption[] = [
  { value: "A", label: "A" },
  { value: "B", label: "B" },
  { value: "C", label: "C" },
  { value: "D", label: "D" },
  { value: "E", label: "E" },
  { value: "U", label: "Unrated" },
];

export const GENDER_OPTIONS: FilterOption[] = [
  { value: "F", label: "Female" },
  { value: "M", label: "Male" },
  { value: "O", label: "Other" },
];

export function optionLabel(options: FilterOption[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? "";
}

export function parseFencerFilters(query: SearchParams) {
  const team = readStringParam(query, "team");
  const rating = readStringParam(query, "rating");
  const gender = readStringParam(query, "gender");
  const weapon = readStringParam(query, "weapon");
  const ageCategory = readStringParam(query, "ageCategory");

  return {
    search: readStringParam(query, "q"),
    // Values the backend would reject are dropped, since a 422 would break the page.
    team: team && team.length <= MAX_CLUB_LENGTH ? team : undefined,
    rating: RATING_OPTIONS.some((option) => option.value === rating) ? rating : undefined,
    gender: GENDER_OPTIONS.some((option) => option.value === gender) ? gender : undefined,
    // Weapon and age category live on events, so they share the event filters' labels.
    weapon: Object.hasOwn(WEAPON_LABELS, weapon) ? weapon : undefined,
    ageCategory: Object.hasOwn(AGE_LABELS, ageCategory) ? ageCategory : undefined,
  };
}

export const DIVISION_CHOICES = [
  "None (Open event)",
  "Division I-A",
  "Division I (C & above)",
  "Division II (C & under)",
  "Division III (D & under)",
  "E & under",
  "Unrated only",
];

// The design's rating dropdown: plain letters, with None at the top for "no rating picked".
export const NO_RATING = "None";

export const RATING_CHOICES = [NO_RATING, "A", "B", "C", "D", "E", "U"].map((value) => ({ value, label: value }));

// The `checkedIn` list filter: "true" is present, "false" is absent.
export const CHECK_IN_OPTIONS: FilterOption[] = [
  { value: "true", label: "Present" },
  { value: "false", label: "Absent" },
];

// Anything else is dropped, since the backend rejects it.
function parseCheckInFilter(value: string): string | undefined {
  return CHECK_IN_OPTIONS.some((option) => option.value === value) ? value : undefined;
}

export function parseBirthdateFilter(value: string): string | undefined {
  const date = parseDateParam(value);
  return date && date <= new Date() ? formatDateParam(date) : undefined;
}

export function parseAdminFencerFilters(query: SearchParams) {
  const division = readStringParam(query, "division");

  return {
    checkedIn: parseCheckInFilter(readStringParam(query, "checkedIn")),
    birthdate: parseBirthdateFilter(readStringParam(query, "birthdate")),
    division: DIVISION_CHOICES.includes(division) ? division : undefined,
  };
}
