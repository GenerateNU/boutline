// Must match the backend's middlewares.ClientIPHeader and ProxySecretHeader.
export const CLIENT_IP_HEADER = "x-boutline-client-ip";
export const PROXY_SECRET_HEADER = "x-boutline-proxy-secret";

// Vercel's edge overwrites both headers with the visitor's address, so neither can be
// forged on Vercel; Next's dev server sets x-forwarded-for locally.
function visitorIP(incoming: Headers): string | null {
  return incoming.get("x-real-ip") ?? incoming.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

// The backend only sees Next's address, so Next names the visitor for its rate limits.
// The shared secret is what lets the backend trust the header, since anyone can call
// the API directly; without it nothing is sent and the backend uses the connection's address.
export function clientIPHeaders(incoming: Headers): Record<string, string> {
  const secret = process.env.PROXY_SHARED_SECRET;
  const ip = visitorIP(incoming);
  if (!secret || !ip) {
    return {};
  }
  return { [CLIENT_IP_HEADER]: ip, [PROXY_SECRET_HEADER]: secret };
}
