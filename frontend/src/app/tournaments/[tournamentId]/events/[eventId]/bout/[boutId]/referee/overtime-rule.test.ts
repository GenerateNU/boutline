import { overtimeBlocker } from "./overtime-rule";

describe("overtimeBlocker", () => {
  it.each([
    { name: "untimed and tied", scores: [2, 2], timed: false, timeUp: false, message: null },
    { name: "timed, tied, time up", scores: [2, 2], timed: true, timeUp: true, message: null },
    { name: "timed, tied, time left", scores: [2, 2], timed: true, timeUp: false, message: "Overtime starts once time runs out." },
    { name: "not tied", scores: [3, 2], timed: false, timeUp: false, message: "Overtime is only for a tied score." },
  ] as const)("$name", ({ scores, timed, timeUp, message }) => {
    expect(overtimeBlocker({ scores: [...scores], timed, timeUp })).toBe(message);
  });
});
