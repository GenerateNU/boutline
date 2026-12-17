import { nullOnStatus } from "@/services/null-on-status";
import { serverRequest } from "@/services/server-request";
import type { Bout } from "@/features/bout/types/bout";

// The backend answers 404 for an unknown bout and 422 for an id that isn't a UUID; the screen reports those itself.
const NOT_FOUND_STATUSES = [404, 422];

export async function getBoutPoolId(boutId: string): Promise<string | null> {
  const bout = await nullOnStatus(
    () => serverRequest<Bout>(`/bouts/${encodeURIComponent(boutId)}`),
    NOT_FOUND_STATUSES,
  );
  return bout && bout.pool_id;
}
