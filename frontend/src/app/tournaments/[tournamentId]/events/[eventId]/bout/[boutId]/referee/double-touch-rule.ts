// Why a double touch can't be given, or null when it can.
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
