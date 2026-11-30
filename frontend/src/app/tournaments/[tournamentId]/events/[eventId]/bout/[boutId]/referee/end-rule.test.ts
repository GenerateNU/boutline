import { endBlocker } from "./end-rule";

const SCORING = { kind: "scoring" } as const;

describe("endBlocker", () => {
  it.each([
    { name: "a decided bout can always end", phase: { kind: "decided", winnerId: "a" } as const, scores: [5, 3], timed: true, timeUp: false, blocked: false },
    { name: "untimed, someone ahead", phase: SCORING, scores: [3, 2], timed: false, timeUp: false, blocked: false },
    { name: "untimed and tied", phase: SCORING, scores: [2, 2], timed: false, timeUp: false, blocked: true },
    { name: "timed with time left", phase: SCORING, scores: [3, 2], timed: true, timeUp: false, blocked: true },
    { name: "timed once time is up", phase: SCORING, scores: [3, 2], timed: true, timeUp: true, blocked: false },
    { name: "timed, time up but tied", phase: SCORING, scores: [2, 2], timed: true, timeUp: true, blocked: true },
  ] as const)("$name", ({ phase, scores, timed, timeUp, blocked }) => {
    expect(endBlocker({ phase, scores: [...scores], timed, timeUp }) !== null).toBe(blocked);
  });
});
