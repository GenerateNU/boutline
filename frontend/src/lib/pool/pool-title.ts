import { PoolBoard } from "@/types/pool-board";

export function poolTitle(pool: PoolBoard): string {
  return pool.strip ? `Pool ${pool.number} · ${pool.strip}` : `Pool ${pool.number}`;
}
