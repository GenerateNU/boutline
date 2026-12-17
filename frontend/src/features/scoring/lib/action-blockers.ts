// Each returns why the referee can't take the action yet, or null when they can.

export function doubleTouchBlocker(scores: [number, number], pointsToWin: number, inOvertime: boolean) {
  if (inOvertime) {
    return "No double touches in overtime: the next touch decides the bout.";
  }
  const matchPoint = pointsToWin - 1;
  if (scores[0] === matchPoint && scores[1] === matchPoint) {
    return `Annulled at ${matchPoint} - ${matchPoint}: both fencers can't win.`;
  }
  return null;
}

interface EndBlockerInput {
  decided: boolean;
  tied: boolean;
  inOvertime: boolean;
  // The referee runs the clock on this screen and it hasn't run out.
  timeLeft: boolean;
}

// When time is kept elsewhere the referee decides when it's up, and a tie in overtime
// goes to the advantage fencer.
export function endBlocker({ decided, tied, inOvertime, timeLeft }: EndBlockerInput) {
  if (decided) {
    return null;
  }
  if (tied && !inOvertime) {
    return "A tied bout can't end. Start overtime.";
  }
  if (timeLeft) {
    return "You can end the bout once time runs out.";
  }
  return null;
}
