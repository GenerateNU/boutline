import { serverRequest } from "@/services/server-request";
import { BoutStatus } from "@/types/bout";

export interface UnfinishedBouts {
  active: number;
  upcoming: number;
}

interface BoutCount {
  total: number;
}

async function countBouts(tournamentId: string, status: BoutStatus): Promise<number> {
  const { total } = await serverRequest<BoutCount>("/bouts", {
    params: { tournament_id: tournamentId, status, limit: 1 },
  });
  return total;
}

export async function getUnfinishedBouts(tournamentId: string): Promise<UnfinishedBouts> {
  const [active, upcoming] = await Promise.all([
    countBouts(tournamentId, "active"),
    countBouts(tournamentId, "upcoming"),
  ]);
  return { active, upcoming };
}
