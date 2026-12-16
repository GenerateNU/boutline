import { act, renderHook } from "@testing-library/react";

import { LIVE_POLL_INTERVAL_MS, LiveQueryOptions, useLiveQuery } from "@/lib/hooks/use-live-query";

interface Page {
  name: string;
}

interface Deferred {
  promise: Promise<Page>;
  resolve: (page: Page) => void;
  reject: (error: Error) => void;
}

function deferred(): Deferred {
  let resolve!: (page: Page) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<Page>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const SEED = { key: "seed", value: { name: "seed page" } };

function setup(load: jest.Mock, options: LiveQueryOptions<Page> = { seed: SEED }) {
  return renderHook(
    ({ key, enabled }) => useLiveQuery(key, load, { ...options, enabled: enabled ?? options.enabled }),
    { initialProps: { key: "seed", enabled: undefined as boolean | undefined } },
  );
}

async function tick(ms = LIVE_POLL_INTERVAL_MS) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

function setVisibility(state: "hidden" | "visible") {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

describe("useLiveQuery", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    setVisibility("visible");
    jest.useRealTimers();
  });

  it("shows the seed without loading", () => {
    const load = jest.fn();
    const { result } = setup(load);

    expect(result.current.value).toBe(SEED.value);
    expect(result.current.error).toBeNull();
    expect(result.current.updatedAt).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it("clears the value on a key change, then shows the loaded value", async () => {
    const load = jest.fn().mockResolvedValue({ name: "a" });
    const { result, rerender } = setup(load);

    rerender({ key: "a", enabled: undefined });
    expect(result.current.value).toBeNull();

    await tick(0);
    expect(result.current.value).toEqual({ name: "a" });
    expect(result.current.updatedAt).not.toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("polls every interval and updates in place", async () => {
    const load = jest
      .fn()
      .mockResolvedValueOnce({ name: "one" })
      .mockResolvedValueOnce({ name: "two" });
    const { result, rerender } = setup(load);
    rerender({ key: "a", enabled: undefined });
    await tick(0);

    await tick(LIVE_POLL_INTERVAL_MS - 1);
    expect(load).toHaveBeenCalledTimes(1);
    await tick(1);

    expect(load).toHaveBeenCalledTimes(2);
    expect(result.current.value).toEqual({ name: "two" });
  });

  it("first polls an interval after mounting on the seed", async () => {
    const load = jest.fn().mockResolvedValue({ name: "fresh" });
    const { result } = setup(load);

    await tick(LIVE_POLL_INTERVAL_MS - 1);
    expect(load).not.toHaveBeenCalled();
    await tick(1);

    expect(result.current.value).toEqual({ name: "fresh" });
  });

  it("makes no second request while one is pending", async () => {
    const pending = deferred();
    const load = jest.fn().mockReturnValue(pending.promise);
    const { rerender } = setup(load);
    rerender({ key: "a", enabled: undefined });

    await tick(LIVE_POLL_INTERVAL_MS * 3);
    expect(load).toHaveBeenCalledTimes(1);

    await act(async () => {
      pending.resolve({ name: "a" });
    });
    await tick();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("pauses while hidden and polls at once on return after a full interval", async () => {
    const load = jest.fn().mockResolvedValue({ name: "x" });
    setup(load);

    setVisibility("hidden");
    await tick(LIVE_POLL_INTERVAL_MS * 3);
    expect(load).not.toHaveBeenCalled();

    setVisibility("visible");
    await tick(0);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("waits out the remainder when returning sooner than an interval", async () => {
    const load = jest.fn().mockResolvedValue({ name: "x" });
    setup(load);

    await tick(3000);
    setVisibility("hidden");
    await tick(2000);
    setVisibility("visible");
    await tick(0);
    expect(load).not.toHaveBeenCalled();

    await tick(LIVE_POLL_INTERVAL_MS - 5000);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("drops a late response after a key change", async () => {
    const older = deferred();
    const newer = deferred();
    const load = jest.fn().mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
    const { result, rerender } = setup(load);

    rerender({ key: "a", enabled: undefined });
    rerender({ key: "b", enabled: undefined });
    await act(async () => {
      newer.resolve({ name: "b" });
    });
    await act(async () => {
      older.resolve({ name: "a" });
    });

    expect(result.current.value).toEqual({ name: "b" });
  });

  it("aborts the in-flight request on a key change", async () => {
    const signals: AbortSignal[] = [];
    const load = jest.fn((signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<Page>(() => {});
    });
    const { rerender } = setup(load as unknown as jest.Mock);

    rerender({ key: "a", enabled: undefined });
    rerender({ key: "b", enabled: undefined });

    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);
  });

  it("keeps the value and flags failing on a failed poll, then recovers", async () => {
    const load = jest
      .fn()
      .mockResolvedValueOnce({ name: "one" })
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ name: "three" });
    const { result, rerender } = setup(load);
    rerender({ key: "a", enabled: undefined });
    await tick(0);

    await tick();
    expect(result.current.value).toEqual({ name: "one" });
    expect(result.current.failing).toBe(true);
    expect(result.current.error).toBeNull();

    await tick();
    expect(result.current.value).toEqual({ name: "three" });
    expect(result.current.failing).toBe(false);
  });

  it("reports a failed first load, then loads again on retry", async () => {
    const load = jest
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ name: "a" });
    const { result, rerender } = setup(load);

    rerender({ key: "a", enabled: undefined });
    await tick(0);
    expect(result.current.error).toBe("boom");
    expect(result.current.value).toBeNull();

    act(() => result.current.retry());
    await tick(0);
    expect(result.current.value).toEqual({ name: "a" });
    expect(result.current.error).toBeNull();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("recovers from a failed first load on the next tick", async () => {
    const load = jest
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ name: "a" });
    const { result, rerender } = setup(load);

    rerender({ key: "a", enabled: undefined });
    await tick(0);
    expect(result.current.error).toBe("boom");

    await tick();
    expect(result.current.value).toEqual({ name: "a" });
    expect(result.current.error).toBeNull();
  });

  it("refetches the seed key when it returns before the other key settles", async () => {
    const pending = deferred();
    const load = jest
      .fn()
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce({ name: "seed again" });
    const { result, rerender } = setup(load);

    rerender({ key: "a", enabled: undefined });
    rerender({ key: "seed", enabled: undefined });
    expect(result.current.value).toBeNull();
    await tick(0);
    expect(result.current.value).toEqual({ name: "seed again" });

    await act(async () => {
      pending.resolve({ name: "a" });
    });
    expect(result.current.value).toEqual({ name: "seed again" });
  });

  it("makes no requests while disabled", async () => {
    const load = jest.fn().mockResolvedValue({ name: "a" });
    const { result, rerender } = setup(load, { enabled: false });
    rerender({ key: "a", enabled: false });

    await tick(LIVE_POLL_INTERVAL_MS * 3);
    expect(load).not.toHaveBeenCalled();
    expect(result.current.value).toBeNull();

    rerender({ key: "a", enabled: true });
    await tick(0);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("keeps the previous value while a new key loads when asked to", async () => {
    const next = deferred();
    const load = jest.fn().mockReturnValueOnce(next.promise);
    const { result, rerender } = setup(load, { seed: SEED, keepPrevious: true });

    rerender({ key: "a", enabled: undefined });
    expect(result.current.value).toBe(SEED.value);

    await act(async () => {
      next.resolve({ name: "a" });
    });
    expect(result.current.value).toEqual({ name: "a" });
  });

  it("uses the seed only for its own key", async () => {
    const load = jest.fn().mockResolvedValue({ name: "other" });
    const { result } = renderHook(() => useLiveQuery("other", load, { seed: SEED }));

    expect(result.current.value).toBeNull();
    await tick(0);
    expect(result.current.value).toEqual({ name: "other" });
  });

  describe("with poll off", () => {
    it("loads once and never again", async () => {
      const load = jest.fn().mockResolvedValue({ name: "a" });
      const { result, rerender } = setup(load, { seed: SEED, poll: false });
      rerender({ key: "a", enabled: undefined });
      await tick(0);

      await tick(LIVE_POLL_INTERVAL_MS * 3);
      expect(load).toHaveBeenCalledTimes(1);
      expect(result.current.value).toEqual({ name: "a" });
    });

    it("loads once for a new key", async () => {
      const load = jest.fn().mockResolvedValue({ name: "x" });
      const { rerender } = setup(load, { seed: SEED, poll: false });
      rerender({ key: "a", enabled: undefined });
      await tick(LIVE_POLL_INTERVAL_MS * 2);
      rerender({ key: "b", enabled: undefined });
      await tick(LIVE_POLL_INTERVAL_MS * 2);

      expect(load).toHaveBeenCalledTimes(2);
    });

    it("still loads again on retry", async () => {
      const load = jest
        .fn()
        .mockRejectedValueOnce(new Error("boom"))
        .mockResolvedValueOnce({ name: "a" });
      const { result, rerender } = setup(load, { seed: SEED, poll: false });
      rerender({ key: "a", enabled: undefined });
      await tick(LIVE_POLL_INTERVAL_MS * 2);
      expect(result.current.error).toBe("boom");
      expect(load).toHaveBeenCalledTimes(1);

      act(() => result.current.retry());
      await tick(0);
      expect(result.current.value).toEqual({ name: "a" });
      expect(load).toHaveBeenCalledTimes(2);
    });
  });
});
