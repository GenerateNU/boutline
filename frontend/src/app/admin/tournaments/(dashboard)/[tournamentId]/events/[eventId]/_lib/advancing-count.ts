// Mirrors the backend's tableau cut (directelimination.advancing): the quota rounds up, and
// everyone tied with the last qualifier advances too. `places` is the stage ranking, best first.
export function advancingCount(places: number[], advancePercent: number): number {
  const quota = Math.ceil((places.length * advancePercent) / 100);
  if (quota === 0) {
    return 0;
  }
  const cutPlace = places[quota - 1];
  return places.filter((place) => place <= cutPlace).length;
}
