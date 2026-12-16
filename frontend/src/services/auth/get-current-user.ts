import { apiRequest } from "@/services/api-request";
import type { AuthUser } from "@/types/auth";

export function getCurrentUser(): Promise<AuthUser> {
  return apiRequest<AuthUser>("/auth/me");
}
