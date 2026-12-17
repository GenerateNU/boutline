import type { RefereeStatus } from "@/features/referee/types/referee";
import { ConfirmAction } from "./types/confirm-action";
import { AssignmentTarget } from "./types/assignment-target";

// In filter order, with the labels the filter and its chips show.
export const REFEREE_STATUS_OPTIONS: { value: RefereeStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "scheduled", label: "Scheduled" },
  { value: "occupied", label: "Occupied" },
];

export const SUGGESTION_LIMIT = 10;

// Each action's past tense, for the toast once it's done.
export const CONFIRM_LABELS: Record<ConfirmAction, string> = { remove: "Removed", unassign: "Unassigned" };

export const EMPTY_TARGET: AssignmentTarget = { eventId: "", poolId: "", boutId: "" };

export const WORDINGS = {
  modal: {
    labels: { event: "Event", pool: "Pool", bout: "Bout" },
    placeholders: { event: "Select an event", pool: "Select a pool", bout: "Select a bout" },
  },
  sheet: {
    labels: { event: "Event Name", pool: "Pool Number", bout: "Bout Number" },
    placeholders: { event: "Select an option", pool: "Select a pool", bout: "Select a bout" },
  },
};

export const PAGE_SIZE = 20;

// Emails are personally identifiable information, and managing PII is out of scope
// for #350, so searching and autofilling by email stays off until it's handled.
// Turning this on shows the Email filter to the tournament's admins.
export const PII_EMAIL_SEARCH_ENABLED = false;
