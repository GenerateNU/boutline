import { ApiError, problemMessage } from "@/services/api-request";
import { QueryParams, toSearchParams } from "@/services/query-params";
import { visitorCredentials } from "@/services/visitor-credentials";

const API_PROXY_TARGET = process.env.API_PROXY_TARGET ?? "http://localhost:8000";

interface ServerRequestOptions {
  params?: QueryParams;
  // Omitted, the request carries the visitor's own session and unlocked tournaments. The proxy
  // runs outside a request scope, so it passes its token explicitly.
  token?: string;
  signal?: AbortSignal;
}

// Server Components and Server Actions fetch Node-side, where apiRequest's relative
// /api/v1 path throws, so they go straight to the backend at this URL.
export function serverURL(path: string): URL {
  return new URL(`/api/v1${path}`, API_PROXY_TARGET);
}

// The server-side counterpart of apiRequest.
export async function serverRequest<T>(
  path: string,
  { params = {}, token, signal }: ServerRequestOptions = {},
): Promise<T> {
  const url = serverURL(path);
  url.search = toSearchParams(params).toString();

  const headers = token ? { Authorization: `Bearer ${token}` } : await visitorCredentials();
  const response = await fetch(url, {
    cache: "no-store",
    headers: Object.keys(headers).length > 0 ? headers : undefined,
    signal,
  });
  if (!response.ok) {
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      // No JSON body (e.g. a proxy error page); problemMessage falls back to the status.
    }
    throw new ApiError(`GET ${path}: ${problemMessage(body, response.status)}`, response.status);
  }
  return response.json();
}
