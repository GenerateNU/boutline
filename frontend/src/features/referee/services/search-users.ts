import { apiRequest } from "@/services/api-request";
import type { AuthUser } from "@/features/auth/types/auth";
import type { ListResponse } from "@/types/list-response";

export function searchUsers(term: string, limit: number): Promise<ListResponse<AuthUser>> {
  const query = new URLSearchParams({ q: term, limit: String(limit) });
  return apiRequest<ListResponse<AuthUser>>(`/users?${query}`);
}
