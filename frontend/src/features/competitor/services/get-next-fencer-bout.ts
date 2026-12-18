import { apiRequest } from "@/services/api-request";
import { BoutStatus } from "@/features/bout/types/bout";

// One bout as GET /competitors/{id}/bouts returns it, from that fencer's side.
interface CompetitorBoutResponse {
  id: string;
  status: BoutStatus;
  pool_id: string | null;
  pool_number: number | null;
  round_size: number | null;
}

export interface NextFencerBout {
  id: string;
  status: BoutStatus;
  poolId: string | null;
  poolNumber: number | null;
  roundSize: number | null;
  strip: string | null;
}

// The active bout, else the first upcoming one; null once the fencer has none left.
export async function getNextFencerBout(competitorId: string): Promise<NextFencerBout | null> {
  const { data } = await apiRequest<{ data: CompetitorBoutResponse[] }>(
    `/competitors/${encodeURIComponent(competitorId)}/bouts`,
  );
  // Bouts come in fencing order, so the first upcoming one is next.
  const bout = data.find(({ status }) => status === "active") ?? data.find(({ status }) => status === "upcoming");
  if (!bout) {
    return null;
  }
  // Only the bout itself has its strip.
  const { location } = await apiRequest<{ location: string | null }>(`/bouts/${encodeURIComponent(bout.id)}`);
  return {
    id: bout.id,
    status: bout.status,
    poolId: bout.pool_id,
    poolNumber: bout.pool_number,
    roundSize: bout.round_size,
    strip: location,
  };
}
