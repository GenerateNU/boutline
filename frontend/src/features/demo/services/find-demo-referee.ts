import { DEFAULT_REFEREE_EMAIL } from "@/features/demo/lib/demo-accounts";
import type { AuthUser } from "@/features/auth/types/auth";
import { apiRequest } from "@/services/api-request";
import { toSearchParams } from "@/services/query-params";
import type { ListResponse } from "@/types/list-response";

export async function findDemoReferee(): Promise<AuthUser | null> {
  const result = await apiRequest<ListResponse<AuthUser>>(
    `/users?${toSearchParams({ q: DEFAULT_REFEREE_EMAIL, limit: 1 })}`,
  );
  return result.data[0] ?? null;
}
