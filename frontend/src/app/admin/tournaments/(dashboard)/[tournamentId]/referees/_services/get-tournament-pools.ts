import type { TournamentEvent } from "@/features/event/types/event";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import { serverRequest } from "@/services/server-request";
import type { ListResponse } from "@/types/list-response";

// The backend's maximum page size; no event has anywhere near this many pools.
const POOL_LIMIT = 100;

export interface BoutOption {
  id: string;
  label: string;
  upcoming: boolean;
}

export interface PoolOption {
  id: string;
  label: string;
  // A finished pool can't take a referee.
  open: boolean;
  bouts: BoutOption[];
}

export interface EventPools {
  id: string;
  name: string;
  pools: PoolOption[];
}

async function getEventPools({ id, name }: TournamentEvent): Promise<EventPools> {
  const { data } = await serverRequest<ListResponse<PoolBoard>>("/pool-sheets", {
    params: { event_id: id, limit: POOL_LIMIT },
  });
  const pools = data.map((pool) => ({
    id: pool.id,
    label: `Pool ${pool.number}`,
    open: pool.status !== "ended",
    bouts: pool.bouts.map((bout) => ({
      id: bout.id,
      label: `Bout ${bout.slot}`,
      upcoming: bout.status === "upcoming",
    })),
  }));
  return { id, name, pools };
}

// Every event with its pools and their bouts, one request per event.
export function getTournamentPools(events: TournamentEvent[]): Promise<EventPools[]> {
  return Promise.all(events.map(getEventPools));
}
