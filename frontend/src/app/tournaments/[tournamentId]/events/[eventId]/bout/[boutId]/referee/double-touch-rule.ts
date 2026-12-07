// Why a double touch can't be given, or null when it can. At one touch from the
// target a double would win the bout for both fencers, so it is annulled; in overtime
// the next touch decides the bout, so there are none.
export function doubleTouchBlocker(scores: [number, number], pointsToWin: number, inOvertime: boolean): string | null {
  if (inOvertime) {
    return "No double touches in overtime: the next touch decides the bout.";
  }
  const matchPoint = pointsToWin - 1;
  if (scores[0] === matchPoint && scores[1] === matchPoint) {
    return `Annulled at ${matchPoint} - ${matchPoint}: both fencers can't win.`;
  }
  return null;
}
