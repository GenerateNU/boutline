import { doubleTouchBlocker } from "./double-touch-rule";

describe("doubleTouchBlocker", () => {
  it.each([
    { scores: [4, 4], pointsToWin: 5, inOvertime: false, message: "Annulled at 4 - 4: both fencers can't win." },
    { scores: [14, 14], pointsToWin: 15, inOvertime: false, message: "Annulled at 14 - 14: both fencers can't win." },
    { scores: [0, 0], pointsToWin: 1, inOvertime: false, message: "Annulled at 0 - 0: both fencers can't win." },
    { scores: [3, 3], pointsToWin: 5, inOvertime: false, message: null },
    { scores: [4, 3], pointsToWin: 5, inOvertime: false, message: null },
    { scores: [0, 0], pointsToWin: 5, inOvertime: false, message: null },
    { scores: [3, 3], pointsToWin: 5, inOvertime: true, message: "No double touches in overtime: the next touch decides the bout." },
    { scores: [4, 4], pointsToWin: 5, inOvertime: true, message: "No double touches in overtime: the next touch decides the bout." },
  ] as const)("$scores to $pointsToWin, overtime $inOvertime -> $message", ({ scores, pointsToWin, inOvertime, message }) => {
    expect(doubleTouchBlocker([...scores], pointsToWin, inOvertime)).toBe(message);
  });
});
