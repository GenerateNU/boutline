import { ApiError } from "@/services/api-request";
import { serverRequest } from "@/services/server-request";
import type { Bout } from "@/features/bout/types/bout";

// The backend answers 404 for an unknown bout and 422 for an id that isn't a UUID; the screen reports those itself.
const NOT_FOUND_STATUSES = [404, 422];

export async function getBoutPoolId(boutId: string): Promise<string | null> {
  try {
    const bout = await serverRequest<Bout>(`/bouts/${encodeURIComponent(boutId)}`);
    return bout.pool_id;
  } catch (err) {
    if (err instanceof ApiError && NOT_FOUND_STATUSES.includes(err.status)) {
      return null;
    }
    throw err;
  }
}
