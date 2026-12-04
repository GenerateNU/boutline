import type { TournamentEvent } from "@/features/event/types/event";
import type { PoolBoard, PoolBout } from "@/features/pool/types/pool-board";
import { serverRequest } from "@/services/server-request";
import type { ListResponse } from "@/types/list-response";

// The backend's maximum page size; no event has anywhere near this many pools.
const POOL_LIMIT = 100;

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

async function getEventPools({ id, name }: TournamentEvent): Promise<EventPools> {
  const { data } = await serverRequest<ListResponse<RefereedPool>>("/pool-sheets", {
    params: { event_id: id, limit: POOL_LIMIT },
  });
  const pools = data.map((pool) => ({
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
  }));
  return { id, name, pools };
}

// Every event with its pools and their bouts, one request per event.
export function getTournamentPools(events: TournamentEvent[]): Promise<EventPools[]> {
  return Promise.all(events.map(getEventPools));
}
