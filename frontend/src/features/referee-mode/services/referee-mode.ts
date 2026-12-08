import { apiRequest } from "@/services/api-request";
import type { Bout, BoutStatus, RefereeMode } from "@/types/bout";

export function getBout(boutId: string) {
  return apiRequest<Bout>(`/bouts/${boutId}`);
}

// Saving the mode needs the bout's referee, so an upcoming bout is claimed first, as
// starting one is.
export async function chooseRefereeMode(boutId: string, status: BoutStatus, mode: RefereeMode) {
  if (status === "upcoming") {
    await apiRequest(`/bouts/${boutId}/claim`, { method: "POST" });
  }
  return apiRequest<Bout>(`/bouts/${boutId}/referee-mode`, {
    method: "PUT",
    body: JSON.stringify({ referee_mode: mode }),
  });
}
