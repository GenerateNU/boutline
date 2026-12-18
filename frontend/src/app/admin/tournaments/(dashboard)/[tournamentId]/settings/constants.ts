import { NONE_OPTION } from "../constants";
import { SANCTIONING_AUTHORITY_OPTIONS } from "@/features/tournament/constants";

export const AUTHORITY_CHOICES = [NONE_OPTION, ...SANCTIONING_AUTHORITY_OPTIONS];

// In form order, so the loading skeleton can list the same fields.
export const TOURNAMENT_SETTINGS_LABELS = {
  name: "Tournament Name",
  location: "Location",
  venue: "Venue",
  authority: "Authority",
  date: "Date",
  time: "Time",
};
