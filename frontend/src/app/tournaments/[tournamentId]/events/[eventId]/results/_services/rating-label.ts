export function ratingLabel(rating: string, ratingYear: number | null): string {
  if (rating === "U" || ratingYear === null) {
    return rating;
  }
  return rating + String(ratingYear).padStart(2, "0");
}
