import { cookies } from "next/headers";

// Duplicates SESSION_COOKIE from features/auth: services must not import features.
const SESSION_COOKIE = "boutline_session";

// What the /api rewrite and proxy add for browser calls, rebuilt for a server fetch: the
// bearer token, plus the whole cookie header so the backend sees unlocked private tournaments.
export async function visitorCredentials(): Promise<Record<string, string>> {
  const cookieStore = await cookies();
  const headers: Record<string, string> = {};
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (cookieStore.getAll().length > 0) {
    headers.Cookie = cookieStore.toString();
  }
  return headers;
}
