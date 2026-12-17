import { EventWeapon } from "@/features/event/types/event";
import { Bout } from "@/features/bout/types/bout";
import { Competitor } from "@/features/competitor/types/competitor";

export interface Matchup {
  bout: Bout;
  competitors: [Competitor, Competitor];
  weapon: EventWeapon | null;
}
