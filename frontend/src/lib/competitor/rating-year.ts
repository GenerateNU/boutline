// The API keeps the year a rating was earned as two digits (0–99); the forms show all four.
export function fullRatingYear(ratingYear: number | null): string {
  return ratingYear === null ? "" : String(2000 + ratingYear);
}

export function isRatingYear(value: string): boolean {
  return /^\d{4}$/.test(value) && Number(value) >= 2000 && Number(value) <= new Date().getFullYear();
}

export function apiRatingYear(value: string): number {
  return Number(value) % 100;
}
