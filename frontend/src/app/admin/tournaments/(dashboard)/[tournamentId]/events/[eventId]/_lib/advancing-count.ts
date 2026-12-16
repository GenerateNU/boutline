// Mirrors directelimination.advancing: quota rounds up, ties at the cut advance.
export function advancingCount(places: number[], advancePercent: number): number {
  const quota = Math.ceil((places.length * advancePercent) / 100);
  if (quota === 0) {
    return 0;
  }
  const cutPlace = places[quota - 1];
  return places.filter((place) => place <= cutPlace).length;
}
