import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";

// Duplicates SESSION_COOKIE from features/auth: services must not import features.
const SESSION_COOKIE = "boutline_session";
// Must match the backend's session.UnlockedCodeCookiePrefix.
const UNLOCKED_CODE_COOKIE_PREFIX = "boutline_unlocked_code_";

// What the /api rewrite and proxy add for browser calls, rebuilt for a server fetch: the
// bearer token, plus only the session and unlocked-code cookies so the backend sees unlocked
// private tournaments without the rest of the jar leaking to it.
export async function visitorCredentials(): Promise<Record<string, string>> {
  let cookieStore;
  try {
    cookieStore = await cookies();
  } catch (error) {
    // cookies() throws outside a request scope; Next's own dynamic signals must still propagate.
    unstable_rethrow(error);
    return {};
  }
  const headers: Record<string, string> = {};
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const forwarded = cookieStore
    .getAll()
    .filter(({ name }) => name === SESSION_COOKIE || name.startsWith(UNLOCKED_CODE_COOKIE_PREFIX))
    .map(({ name, value }) => `${name}=${encodeURIComponent(value)}`);
  if (forwarded.length > 0) {
    headers.Cookie = forwarded.join("; ");
  }
  return headers;
}
