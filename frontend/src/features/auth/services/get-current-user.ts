import { apiRequest } from "@/services/api-request";
import type { AuthUser } from "@/features/auth/types/auth";

export function getCurrentUser(): Promise<AuthUser> {
  return apiRequest<AuthUser>("/auth/me");
}
