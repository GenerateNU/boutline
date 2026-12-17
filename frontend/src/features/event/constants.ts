import { Status } from "@/types/status";
import { EventStatus, EventFormat } from "@/features/event/types/event";
import { MAX_FENCERS_PER_POOL, MIN_FENCERS_PER_POOL } from "@/features/pool/lib/pool-limits";
import { TYPE_OPTIONS, AGE_OPTIONS } from "@/features/event/lib/event-filters";
import { NONE_OPTION } from "@/features/tournament/constants";

export const FILTER_PARAMS = ["weapon", "age", "gender", "status", "type"];

export const NO_VALUES = Object.fromEntries(FILTER_PARAMS.map((param) => [param, ""]));

export const BADGE_STATUS: Record<EventStatus, Status> = {
  upcoming: "not-started",
  active: "in-progress",
  ended: "completed",
};

export const NOT_SET = "Not set";

export const FORMAT_LABELS: Record<EventFormat, string> = {
  pool_then_direct_elimination: "Pools into Direct Elimination",
};

export const FORMAT_OPTIONS = Object.entries(FORMAT_LABELS).map(([value, label]) => ({ value, label }));

export const POOL_SIZE_OPTIONS = Array.from({ length: MAX_FENCERS_PER_POOL - MIN_FENCERS_PER_POOL + 1 }, (_, i) =>
  String(MIN_FENCERS_PER_POOL + i),
);

export const TYPE_CHOICES = [NONE_OPTION, ...TYPE_OPTIONS];

export const AGE_CHOICES = [NONE_OPTION, ...AGE_OPTIONS];

// In form order, so the loading skeleton can list the same fields.
export const EVENT_SETTINGS_LABELS = {
  type: "Type of Event",
  date: "Date",
  time: "Time",
  weapon: "Weapon",
  gender: "Gender Mix",
  ageCategory: "Age Category",
  format: "Event Format",
  ratingLimit: "Rating Level",
  maxPerPool: "Max Fencers per Pool",
};

export const HINT_MS = 3_000;

export const STRIP_DAYS = 4;

export const TABS = [
  { label: "Pools", segment: "pooling" },
  { label: "Tableau", segment: "tableau" },
  { label: "Fencers", segment: "fencers" },
];

export const RESULTS_TAB = { label: "Results", segment: "results" };
