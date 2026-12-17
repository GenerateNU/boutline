import type { TournamentEvent } from "@/features/event/types/event";
import type { PoolBoard, PoolBout } from "@/features/pool/types/pool-board";
import { getAllPages, PAGE_LIMIT } from "@/services/get-all-pages";
import { serverRequest } from "@/services/server-request";
import type { ListResponse } from "@/types/list-response";

interface PoolReferee {
  id: string;
  first_name: string;
  last_name: string;
}

// Pool sheets also send each pool's and bout's referee; only this page reads them.
interface RefereedPool extends PoolBoard {
  referee: PoolReferee | null;
  bouts: (PoolBout & { referee: PoolReferee | null })[];
}

export interface HeldBy {
  id: string;
  name: string;
}

export interface BoutOption {
  id: string;
  label: string;
  upcoming: boolean;
  referee: HeldBy | null;
}

export interface PoolOption {
  id: string;
  label: string;
  // A finished pool can't take a referee.
  open: boolean;
  referee: HeldBy | null;
  bouts: BoutOption[];
}

export interface EventPools {
  id: string;
  name: string;
  pools: PoolOption[];
}

function heldBy(referee: PoolReferee | null): HeldBy | null {
  return referee && { id: referee.id, name: `${referee.first_name} ${referee.last_name}` };
}

function toPoolOption(pool: RefereedPool): PoolOption {
  return {
    id: pool.id,
    label: `Pool ${pool.number}`,
    open: pool.status !== "ended",
    referee: heldBy(pool.referee),
    bouts: pool.bouts.map((bout) => ({
      id: bout.id,
      label: `Bout ${bout.slot}`,
      upcoming: bout.status === "upcoming",
      referee: heldBy(bout.referee),
    })),
  };
}

// Every event with its pools and their bouts, from one paginated request for the whole tournament.
export async function getTournamentPools(tournamentId: string, events: TournamentEvent[]): Promise<EventPools[]> {
  if (events.length === 0) {
    return [];
  }
  const sheets = await getAllPages((offset) =>
    serverRequest<ListResponse<RefereedPool>>("/pool-sheets", {
      params: { tournament_id: tournamentId, limit: PAGE_LIMIT, offset },
    }),
  );
  return events.map(({ id, name }) => ({
    id,
    name,
    pools: sheets.filter((sheet) => sheet.event_id === id).map(toPoolOption),
  }));
}
