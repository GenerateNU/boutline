import { act, renderHook } from "@testing-library/react";

import { useBoutClock } from "./use-bout-clock";

describe("useBoutClock", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each([
    { name: "starts stopped at the full limit", steps: [], remainingMs: 180_000, running: false },
    { name: "counts down while running", steps: ["start", 5_000], remainingMs: 175_000, running: true },
    {
      name: "holds the time while stopped",
      steps: ["start", 5_000, "stop", 10_000],
      remainingMs: 175_000,
      running: false,
    },
    {
      name: "resumes from where it stopped",
      steps: ["start", 5_000, "stop", 10_000, "start", 2_000],
      remainingMs: 173_000,
      running: true,
    },
    { name: "stops itself at zero", steps: ["start", 200_000], remainingMs: 0, running: false },
    { name: "won't restart once time is up", steps: ["start", 200_000, "start", 1_000], remainingMs: 0, running: false },
  ])("$name", ({ steps, remainingMs, running }) => {
    const { result } = renderHook(() => useBoutClock(180));

    for (const step of steps) {
      act(() => {
        if (step === "start") {
          result.current.start();
        } else if (step === "stop") {
          result.current.stop();
        } else {
          jest.advanceTimersByTime(step as number);
        }
      });
    }

    expect(result.current.remainingMs).toBe(remainingMs);
    expect(result.current.running).toBe(running);
  });

  it("follows a limit that arrives after the first render", () => {
    const { result, rerender } = renderHook(({ limit }) => useBoutClock(limit), { initialProps: { limit: 180 } });

    rerender({ limit: 60 });

    expect(result.current.remainingMs).toBe(60_000);
  });
});
