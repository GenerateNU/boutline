import { stateName } from "@/features/location/lib/us-states";
import type { Tournament } from "@/features/tournament/types/tournament";

// city is the organiser's own label and wins when set: they may deliberately
// call an address in Roxbury Crossing "Boston". locality is the geocoder's name
// for the picked point, and the fallback for a row with no label.
function tournamentLocation({ city, locality, state_code }: Tournament): string {
  const place = city ?? locality;
  if (!place) {
    return "";
  }

  return state_code ? `${place}, ${state_code}` : place;
}

// The long form, for a filter chip that has room to spell the state out.
function tournamentRegion({ state_code }: Tournament): string {
  return state_code ? stateName(state_code) : "";
}

export { tournamentLocation, tournamentRegion };
