import { stateName } from "@/lib/location/us-states";
import type { Tournament } from "@/types/tournament";

function tournamentLocation({ city, state_code }: Tournament): string {
  if (!city) {
    return state_code ? stateName(state_code) : "";
  }

  return state_code ? `${city}, ${state_code}` : city;
}

function tournamentRegion({ state_code }: Tournament): string {
  return state_code ? stateName(state_code) : "";
}

export { tournamentLocation, tournamentRegion };
