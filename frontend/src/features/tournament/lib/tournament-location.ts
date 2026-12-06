import { stateName } from "@/features/location/lib/us-states";
import type { Tournament } from "@/features/tournament/types/tournament";

function tournamentLocation({ city, state_code }: Tournament): string {
  if (!city) {
    return "";
  }

  return state_code ? `${city}, ${state_code}` : city;
}

// The long form, for a filter chip that has room to spell the state out.
function tournamentRegion({ state_code }: Tournament): string {
  return state_code ? stateName(state_code) : "";
}

export { tournamentLocation, tournamentRegion };
