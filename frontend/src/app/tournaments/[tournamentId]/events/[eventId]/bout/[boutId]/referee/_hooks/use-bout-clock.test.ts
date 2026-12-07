import { act, renderHook } from "@testing-library/react";

import { BOUT_ID, installBackend } from "../fake-backend";

import { useBoutClock } from "./use-bout-clock";

// A number advances time; add and set change the time remaining.
type Step = "start" | "stop" | number | { add: number } | { set: number };

interface ClockCase {
  name: string;
  saved?: number;
  failSave?: boolean;
  steps: Step[];
  remainingMs: number;
  running: boolean;
  stored: number;
  saveFailed?: boolean;
}

// Lets the fake fetch and apiRequest's promise chain resolve under fake timers.
async function flushSaves() {
  for (let i = 0; i < 5; i += 1) {
    await act(async () => {
      await Promise.resolve();
    });
  }
}

describe("useBoutClock", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each<ClockCase>([
    { name: "starts stopped at the full limit", steps: [], remainingMs: 180_000, running: false, stored: 0 },
    { name: "starts from the time the server saved", saved: 60_000, steps: [], remainingMs: 120_000, running: false, stored: 60_000 },
    { name: "counts down while running", steps: ["start", 4_000], remainingMs: 176_000, running: true, stored: 0 },
    { name: "saves every five seconds while running", steps: ["start", 12_000], remainingMs: 168_000, running: true, stored: 10_000 },
    { name: "a stop saves the time and holds it", steps: ["start", 3_000, "stop", 10_000], remainingMs: 177_000, running: false, stored: 3_000 },
    {
      name: "resumes from where it stopped",
      steps: ["start", 3_000, "stop", 10_000, "start", 2_000],
      remainingMs: 175_000,
      running: true,
      stored: 3_000,
    },
    { name: "resumes from the saved time", saved: 60_000, steps: ["start", 2_000, "stop"], remainingMs: 118_000, running: false, stored: 62_000 },
    { name: "stops itself at zero and saves the full time", steps: ["start", 200_000], remainingMs: 0, running: false, stored: 180_000 },
    { name: "won't restart once time is up", steps: ["start", 200_000, "start", 1_000], remainingMs: 0, running: false, stored: 180_000 },
    {
      name: "puts 10 seconds back while stopped",
      steps: ["start", 30_000, "stop", { add: 10_000 }],
      remainingMs: 160_000,
      running: false,
      stored: 20_000,
    },
    {
      name: "takes 10 seconds off and keeps running",
      steps: ["start", 4_000, { add: -10_000 }],
      remainingMs: 166_000,
      running: true,
      stored: 14_000,
    },
    { name: "sets the time remaining directly", steps: [{ set: 60_000 }], remainingMs: 60_000, running: false, stored: 120_000 },
    { name: "never sets more than the limit", steps: [{ set: 999_000 }], remainingMs: 180_000, running: false, stored: 0 },
    { name: "taking off more than is left stops at time", steps: ["start", { add: -200_000 }], remainingMs: 0, running: false, stored: 180_000 },
    {
      name: "winding back from time lets the clock run again",
      steps: ["start", 200_000, { add: 10_000 }, "start", 2_000],
      remainingMs: 8_000,
      running: true,
      stored: 170_000,
    },
    {
      name: "a wind-back in the same millisecond as a periodic save still wins",
      steps: ["start", 5_000, { add: 10_000 }],
      remainingMs: 180_000,
      running: true,
      stored: 0,
    },
    {
      name: "reports a save that failed",
      failSave: true,
      steps: ["start", 3_000, "stop"],
      remainingMs: 177_000,
      running: false,
      stored: 0,
      saveFailed: true,
    },
  ])("$name", async ({ saved = 0, failSave = false, steps, remainingMs, running, stored, saveFailed = false }) => {
    const { backend } = installBackend([], { clockElapsedMs: saved });
    backend.failNextClock = failSave;
    const { result } = renderHook(() => useBoutClock(BOUT_ID, 180, saved, null));

    for (const step of steps) {
      act(() => {
        if (step === "start") {
          result.current.start();
        } else if (step === "stop") {
          result.current.stop();
        } else if (typeof step === "number") {
          jest.advanceTimersByTime(step);
        } else if ("add" in step) {
          result.current.addRemaining(step.add);
        } else {
          result.current.setRemaining(step.set);
        }
      });
      await flushSaves();
    }

    expect(result.current.remainingMs).toBe(remainingMs);
    expect(result.current.running).toBe(running);
    expect(backend.clockElapsedMs).toBe(stored);
    expect(result.current.saveFailed).toBe(saveFailed);
  });

  it("shows a saved time that arrives after the first render", () => {
    installBackend([]);
    const { result, rerender } = renderHook(({ saved }) => useBoutClock(BOUT_ID, 180, saved, null), {
      initialProps: { saved: 0 },
    });

    rerender({ saved: 30_000 });

    expect(result.current.remainingMs).toBe(150_000);
  });

  it("drops its local time when the period changes and shows the saved time against the new limit", async () => {
    installBackend([]);
    const { result, rerender } = renderHook(
      ({ limit, period }) => useBoutClock(BOUT_ID, limit, 0, period),
      { initialProps: { limit: 180, period: null as string | null } },
    );
    act(() => result.current.start());
    act(() => {
      jest.advanceTimersByTime(4_000);
    });
    await flushSaves();
    expect(result.current.running).toBe(true);

    rerender({ limit: 60, period: "2026-10-14T12:30:00Z" });

    expect(result.current.remainingMs).toBe(60_000);
    expect(result.current.running).toBe(false);
  });
});
