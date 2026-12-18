import { apiRequest } from "@/services/api-request";
import type { Bout, BoutStatus, RefereeMode } from "@/features/bout/types/bout";

export function getBout(boutId: string) {
  return apiRequest<Bout>(`/bouts/${boutId}`);
}

// Choosing a mode and recording a result both need the bout's referee, so an upcoming
// bout is claimed first, as starting one is: a bout with no referee can still be
// refereed by the staff member at the strip.
async function claimIfUpcoming(boutId: string, status: BoutStatus) {
  if (status === "upcoming") {
    await apiRequest(`/bouts/${boutId}/claim`, { method: "POST" });
  }
}

export async function chooseRefereeMode(boutId: string, status: BoutStatus, mode: RefereeMode) {
  await claimIfUpcoming(boutId, status);
  await apiRequest(`/bouts/${boutId}/referee-mode`, {
    method: "PUT",
    body: JSON.stringify({ referee_mode: mode }),
  });
}

export async function recordBoutResult(boutId: string, status: BoutStatus, scores: [number, number]) {
  await claimIfUpcoming(boutId, status);
  await apiRequest(`/bouts/${boutId}/result`, {
    method: "POST",
    body: JSON.stringify({ competitor_1_score: scores[0], competitor_2_score: scores[1] }),
  });
}
