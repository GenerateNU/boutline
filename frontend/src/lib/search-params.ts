export type SearchParams = Record<string, string | string[] | undefined>;

// A repeated key (?q=a&q=b) arrives as an array, which no page expects, so it
// reads as absent.
export function readStringParam(query: SearchParams, key: string): string {
  const value = query[key];
  return typeof value === "string" ? value.trim() : "";
}

// Matches how Next.js hands server components a repeated key as an array, so a
// client-side URLSearchParams reads the same way once converted.
export function toQuery(searchParams: URLSearchParams): SearchParams {
  const query: SearchParams = {};
  for (const key of new Set(searchParams.keys())) {
    const values = searchParams.getAll(key);
    query[key] = values.length === 1 ? values[0] : values;
  }
  return query;
}
