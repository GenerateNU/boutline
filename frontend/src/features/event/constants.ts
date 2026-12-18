import { Status } from "@/types/status";
import type { EventStatus } from "@/features/event/types/event";

export const FILTER_PARAMS = ["weapon", "age", "gender", "status", "type"];

export const NO_VALUES = Object.fromEntries(FILTER_PARAMS.map((param) => [param, ""]));

export const BADGE_STATUS: Record<EventStatus, Status> = {
  upcoming: "not-started",
  active: "in-progress",
  ended: "completed",
};
