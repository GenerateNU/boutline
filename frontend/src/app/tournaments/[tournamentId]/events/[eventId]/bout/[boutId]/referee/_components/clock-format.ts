// Rounds up, so the display reads 0:00 only once time has actually run out.
export function formatClock(remainingMs: number) {
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

// Takes "m:ss" or a plain number of seconds; null for anything else.
export function parseClock(text: string): number | null {
  const match = text.trim().match(/^(?:(\d+):([0-5]\d)|(\d+))$/);
  if (!match) {
    return null;
  }
  const [, minutes, seconds, plainSeconds] = match;
  const totalSeconds = plainSeconds !== undefined ? Number(plainSeconds) : Number(minutes) * 60 + Number(seconds);
  return totalSeconds * 1000;
}
