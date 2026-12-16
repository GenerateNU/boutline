export interface QueryParams {
  [key: string]: string | number | undefined;
}

// Unset and empty values are left out, so optional filters can be passed as they are.
export function toSearchParams(params: QueryParams): URLSearchParams {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }
  return search;
}
