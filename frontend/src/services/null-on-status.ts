import { ApiError } from "@/services/api-request";

// Resolves null when the request fails with one of the given statuses; any other error is rethrown.
export async function nullOnStatus<T>(request: () => Promise<T>, statuses: number[]): Promise<T | null> {
  try {
    return await request();
  } catch (err) {
    if (err instanceof ApiError && statuses.includes(err.status)) {
      return null;
    }
    throw err;
  }
}
