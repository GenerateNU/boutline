import { tableauRoundName } from "@/features/tableau/lib/tableau-round-name";
import { Tableau, TableauFencer } from "@/features/tableau/types/tableau";
import { TableauFencerResponse, TableauResponse } from "@/features/tableau/types/tableau-response";

function toTableauFencer(fencer: TableauFencerResponse): TableauFencer {
  return {
    id: fencer.id,
    firstName: fencer.first_name,
    lastName: fencer.last_name,
    club: fencer.club ?? "",
    seed: fencer.seed,
  };
}

export function toTableau(body: TableauResponse): Tableau {
  return {
    rounds: body.rounds.map((round) => ({
      id: String(round.size),
      size: round.size,
      ...tableauRoundName(round.size),
      bouts: round.bouts.map((bout) => ({
        id: bout.id,
        number: bout.slot,
        status: bout.status,
        location: bout.location ?? undefined,
        top: toTableauFencer(bout.top),
        bottom: toTableauFencer(bout.bottom),
        topScore: bout.top_score ?? undefined,
        bottomScore: bout.bottom_score ?? undefined,
        winnerId: bout.winner_id ?? undefined,
      })),
    })),
  };
}
