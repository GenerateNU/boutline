import { apiRequest } from "@/services/api-request";
import type { BoutStatus } from "@/types/bout";

// An upcoming bout is claimed first, as starting one is, so a bout with no referee
// can still be recorded by the staff member at the strip.
export async function recordBoutResult(boutId: string, status: BoutStatus, scores: [number, number]) {
  if (status === "upcoming") {
    await apiRequest(`/bouts/${boutId}/claim`, { method: "POST" });
  }
  await apiRequest(`/bouts/${boutId}/result`, {
    method: "POST",
    body: JSON.stringify({ competitor_1_score: scores[0], competitor_2_score: scores[1] }),
  });
}
