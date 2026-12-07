import { act, renderHook, waitFor } from "@testing-library/react";

import { useFirstPage } from "./use-first-page";

interface Page {
  name: string;
}

interface Deferred {
  promise: Promise<Page>;
  resolve: (page: Page) => void;
}

function deferred(): Deferred {
  let resolve!: (page: Page) => void;
  const promise = new Promise<Page>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

const SEED = { key: "seed", page: { name: "seed page" } };

function setup(load: jest.Mock) {
  return renderHook(({ key }) => useFirstPage(key, SEED, load), {
    initialProps: { key: "seed" },
  });
}

describe("useFirstPage", () => {
  it("shows the seed without loading", () => {
    const load = jest.fn();
    const { result } = setup(load);

    expect(result.current.page).toBe(SEED.page);
    expect(result.current.error).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it("clears the page on a key change, then shows the loaded page", async () => {
    const load = jest.fn().mockResolvedValue({ name: "a" });
    const { result, rerender } = setup(load);

    rerender({ key: "a" });
    expect(result.current.page).toBeNull();

    await waitFor(() => expect(result.current.page).toEqual({ name: "a" }));
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("drops an older response that resolves after a newer one", async () => {
    const older = deferred();
    const newer = deferred();
    const load = jest.fn().mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
    const { result, rerender } = setup(load);

    rerender({ key: "a" });
    rerender({ key: "b" });
    await act(async () => {
      newer.resolve({ name: "b" });
    });
    await act(async () => {
      older.resolve({ name: "a" });
    });

    expect(result.current.page).toEqual({ name: "b" });
  });

  it("reports an error, then loads again on retry", async () => {
    const load = jest
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ name: "a" });
    const { result, rerender } = setup(load);

    rerender({ key: "a" });
    await waitFor(() => expect(result.current.error).toBe("boom"));
    expect(result.current.page).toBeNull();

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.page).toEqual({ name: "a" }));
    expect(result.current.error).toBeNull();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("retries a failed empty key", async () => {
    const load = jest
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ name: "unfiltered" });
    const { result, rerender } = setup(load);

    rerender({ key: "" });
    await waitFor(() => expect(result.current.error).toBe("boom"));

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.page).toEqual({ name: "unfiltered" }));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("refetches the seed key when it returns before the other key settles", async () => {
    const pending = deferred();
    const load = jest
      .fn()
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce({ name: "seed again" });
    const { result, rerender } = setup(load);

    rerender({ key: "a" });
    rerender({ key: "seed" });
    expect(result.current.page).toBeNull();
    await waitFor(() => expect(result.current.page).toEqual({ name: "seed again" }));

    await act(async () => {
      pending.resolve({ name: "a" });
    });
    expect(result.current.page).toEqual({ name: "seed again" });
  });

  it("refetches when switching back to the seed key", async () => {
    const load = jest
      .fn()
      .mockResolvedValueOnce({ name: "a" })
      .mockResolvedValueOnce({ name: "seed again" });
    const { result, rerender } = setup(load);

    rerender({ key: "a" });
    await waitFor(() => expect(result.current.page).toEqual({ name: "a" }));

    rerender({ key: "seed" });
    expect(result.current.page).toBeNull();
    await waitFor(() => expect(result.current.page).toEqual({ name: "seed again" }));
  });
});
