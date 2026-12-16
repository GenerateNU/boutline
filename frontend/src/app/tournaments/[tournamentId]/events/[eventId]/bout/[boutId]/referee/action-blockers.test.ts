import { doubleTouchBlocker, endBlocker } from "./action-blockers";

const OVERTIME_MESSAGE = "No double touches in overtime: the next touch decides the bout.";
const TIED_MESSAGE = "A tied bout can't end. Start overtime.";
const TIME_MESSAGE = "You can end the bout once time runs out.";

describe("doubleTouchBlocker", () => {
  it.each([
    { scores: [4, 4], pointsToWin: 5, inOvertime: false, message: "Annulled at 4 - 4: both fencers can't win." },
    { scores: [14, 14], pointsToWin: 15, inOvertime: false, message: "Annulled at 14 - 14: both fencers can't win." },
    { scores: [0, 0], pointsToWin: 1, inOvertime: false, message: "Annulled at 0 - 0: both fencers can't win." },
    { scores: [3, 3], pointsToWin: 5, inOvertime: false, message: null },
    { scores: [4, 3], pointsToWin: 5, inOvertime: false, message: null },
    { scores: [0, 0], pointsToWin: 5, inOvertime: false, message: null },
    { scores: [3, 3], pointsToWin: 5, inOvertime: true, message: OVERTIME_MESSAGE },
    { scores: [4, 4], pointsToWin: 5, inOvertime: true, message: OVERTIME_MESSAGE },
  ] as const)("$scores to $pointsToWin, overtime $inOvertime -> $message", ({ scores, pointsToWin, inOvertime, message }) => {
    expect(doubleTouchBlocker([...scores], pointsToWin, inOvertime)).toBe(message);
  });
});

describe("endBlocker", () => {
  it.each([
    { name: "a decided bout can always end", decided: true, tied: false, inOvertime: false, timeLeft: true, message: null },
    { name: "untimed, someone ahead", decided: false, tied: false, inOvertime: false, timeLeft: false, message: null },
    { name: "tied", decided: false, tied: true, inOvertime: false, timeLeft: false, message: TIED_MESSAGE },
    { name: "tied with time left", decided: false, tied: true, inOvertime: false, timeLeft: true, message: TIED_MESSAGE },
    { name: "timed with time left", decided: false, tied: false, inOvertime: false, timeLeft: true, message: TIME_MESSAGE },
    { name: "tied in overtime: advantage wins", decided: false, tied: true, inOvertime: true, timeLeft: false, message: null },
    { name: "overtime with time left", decided: false, tied: true, inOvertime: true, timeLeft: true, message: TIME_MESSAGE },
  ])("$name", ({ decided, tied, inOvertime, timeLeft, message }) => {
    expect(endBlocker({ decided, tied, inOvertime, timeLeft })).toBe(message);
  });
});
