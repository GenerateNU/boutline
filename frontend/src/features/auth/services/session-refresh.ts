import { serverURL } from "@/services/server-request";

// Tokens last 24 hours (the backend's user.UserTokenTTL). One used in its last 6 is
// swapped for a fresh one, so anyone active within a day of their last refresh stays
// signed in.
export const REFRESH_WITHIN_MS = 6 * 60 * 60 * 1000;

// Reads the expiry without verifying the signature: the backend verifies the token on
// every request, and this only decides when to ask it for a new one.
export function tokenExpiresAt(token: string): number | null {
  const payload = token.split(".")[1];
  if (!payload) {
    return null;
  }
  try {
    const { exp } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function needsRefresh(token: string, now = Date.now()): boolean {
  const expiresAt = tokenExpiresAt(token);
  return expiresAt !== null && expiresAt > now && expiresAt - now < REFRESH_WITHIN_MS;
}

// The fresh token, or null when the backend refused or couldn't be reached; the old
// token then stays until it expires or a 401 signs the visitor out.
export async function refreshSessionToken(token: string): Promise<string | null> {
  try {
    const response = await fetch(serverURL("/auth/refresh"), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!response.ok) {
      return null;
    }
    const { token: fresh } = (await response.json()) as { token?: unknown };
    return typeof fresh === "string" ? fresh : null;
  } catch {
    return null;
  }
}
