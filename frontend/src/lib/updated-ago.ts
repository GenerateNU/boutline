const JUST_NOW_MS = 5_000;
const MINUTE_MS = 60_000;
const SECOND_STEP = 5;

export function formatUpdatedAgo(elapsedMs: number): string {
  if (elapsedMs < JUST_NOW_MS) {
    return "Updated just now";
  }
  if (elapsedMs < MINUTE_MS) {
    const seconds = Math.floor(elapsedMs / 1000 / SECOND_STEP) * SECOND_STEP;
    return `Updated ${seconds}s ago`;
  }
  return `Updated ${Math.floor(elapsedMs / MINUTE_MS)} min ago`;
}
