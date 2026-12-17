import { CLIENT_IP_HEADER, PROXY_SECRET_HEADER, clientIPHeaders } from "@/services/client-ip";
import type { ProxyStep } from "@/services/proxy-chain";

// Names the visitor on /api calls. Whatever the browser sent under these names is
// dropped first, so only Next sets them.
export const forwardClientIP: ProxyStep = ({ request, requestHeaders }) => {
  if (!request.nextUrl.pathname.startsWith("/api/")) {
    return undefined;
  }
  requestHeaders.delete(CLIENT_IP_HEADER);
  requestHeaders.delete(PROXY_SECRET_HEADER);
  for (const [name, value] of Object.entries(clientIPHeaders(request.headers))) {
    requestHeaders.set(name, value);
  }
  return undefined;
};
