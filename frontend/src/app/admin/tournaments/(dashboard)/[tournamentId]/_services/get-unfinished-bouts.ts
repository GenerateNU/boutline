import { serverRequest } from "@/services/server-request";
import { BoutStatus } from "@/features/bout/types/bout";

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

// The counts only feed a warning, so a failure leaves them unknown (null) rather than breaking the dashboard.
export async function getUnfinishedBouts(tournamentId: string): Promise<UnfinishedBouts | null> {
  try {
    const [active, upcoming] = await Promise.all([
      countBouts(tournamentId, "active"),
      countBouts(tournamentId, "upcoming"),
    ]);
    return { active, upcoming };
  } catch {
    return null;
  }
}
