import { formatDateParam, parseDateParam } from "@/features/tournament/lib/date-param";
import type { TournamentStatus } from "@/features/tournament/types/tournament";
import { type SearchParams, readStringParam } from "@/lib/search-params";

const STATUSES: TournamentStatus[] = ["pending", "active", "ended"];
const MAX_CLUB_LENGTH = 120;
export const TOURNAMENT_PAGE_SIZE = 20;
export const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;

const STATE_CODE_PATTERN = /^[A-Za-z]{2}$/;
const NEAR_PATTERN = /^(-?\d+(\.\d+)?),(-?\d+(\.\d+)?)$/;
// A whole state's worth of outskirts, and a radius small enough to be useless
// around a city centre, are both left off the slider on purpose.
export const MIN_RADIUS_MI = 10;
export const MAX_RADIUS_MI = 500;
export const DEFAULT_RADIUS_MI = 50;
// Display only, so it is capped and never influences which rows come back.
const MAX_NEAR_LABEL_LENGTH = 120;

// A point the API would reject is dropped rather than sent, since a 422 would
// break the page. The radius is meaningless without one, so it goes too, and
// the label with it.
function parseProximity(query: SearchParams) {
  const unset = { near: undefined, radiusMi: undefined, nearLabel: undefined };

  const near = readStringParam(query, "near");
  if (!NEAR_PATTERN.test(near)) {
    return unset;
  }

  const [latitude, longitude] = near.split(",").map(Number);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return unset;
  }

  const radius = Number(readStringParam(query, "radius_mi"));
  const radiusMi =
    Number.isFinite(radius) && radius > 0
      ? Math.min(Math.max(radius, MIN_RADIUS_MI), MAX_RADIUS_MI)
      : DEFAULT_RADIUS_MI;

  // An absent label means the point is the viewer's own position; a present one
  // names the place that was searched for, so a shared link keeps its meaning.
  const label = readStringParam(query, "near_label").trim();

  return {
    near,
    radiusMi,
    nearLabel: label && label.length <= MAX_NEAR_LABEL_LENGTH ? label : undefined,
  };
}

export function parseTournamentFilters(query: SearchParams) {
  const day = parseDateParam(readStringParam(query, "date") || undefined);
  const tz = readStringParam(query, "tz") || undefined;
  const club = readStringParam(query, "club");
  const country = readStringParam(query, "country");

  const state = readStringParam(query, "state");

  return {
    ...parseProximity(query),
    status: STATUSES.find((status) => status === query.status),
    // No day selected, or an invalid one, lists every date.
    date: day ? formatDateParam(day) : undefined,
    search: readStringParam(query, "q"),
    tz,
    // Values the backend would reject are dropped, since a 422 would break the page.
    club: club && club.length <= MAX_CLUB_LENGTH ? club : undefined,
    country: COUNTRY_CODE_PATTERN.test(country) ? country : undefined,
    state: STATE_CODE_PATTERN.test(state) ? state.toUpperCase() : undefined,
  };
}
