import { endBlocker } from "./end-rule";

const SCORING = { kind: "scoring" } as const;
const TIED_MESSAGE = "A tied bout can't end. Start overtime.";
const TIME_MESSAGE = "You can end the bout once time runs out.";

describe("endBlocker", () => {
  it.each([
    { name: "a decided bout can always end", phase: { kind: "decided", winnerId: "a" } as const, scores: [5, 3], timed: true, timeUp: false, inOvertime: false, message: null },
    { name: "untimed, someone ahead", phase: SCORING, scores: [3, 2], timed: false, timeUp: false, inOvertime: false, message: null },
    { name: "untimed and tied", phase: SCORING, scores: [2, 2], timed: false, timeUp: false, inOvertime: false, message: TIED_MESSAGE },
    { name: "timed with time left", phase: SCORING, scores: [3, 2], timed: true, timeUp: false, inOvertime: false, message: TIME_MESSAGE },
    { name: "timed once time is up", phase: SCORING, scores: [3, 2], timed: true, timeUp: true, inOvertime: false, message: null },
    { name: "timed, time up but tied", phase: SCORING, scores: [2, 2], timed: true, timeUp: true, inOvertime: false, message: TIED_MESSAGE },
    { name: "untimed overtime, tied: advantage wins", phase: SCORING, scores: [2, 2], timed: false, timeUp: false, inOvertime: true, message: null },
    { name: "timed overtime, time left", phase: SCORING, scores: [2, 2], timed: true, timeUp: false, inOvertime: true, message: TIME_MESSAGE },
    { name: "timed overtime, time up", phase: SCORING, scores: [2, 2], timed: true, timeUp: true, inOvertime: true, message: null },
  ] as const)("$name", ({ phase, scores, timed, timeUp, inOvertime, message }) => {
    expect(endBlocker({ phase, scores: [...scores], timed, timeUp, inOvertime })).toBe(message);
  });
});
