import { act, fireEvent, render, screen } from "@testing-library/react";

import { Button } from "@/components/primitives/button";
import {
  installFakeIntersectionObserver,
  reachListEnd,
  showListEnd,
} from "@/lib/hooks/fixtures/fake-intersection-observer";
import { useInfiniteList } from "@/lib/hooks/use-infinite-list";

beforeAll(installFakeIntersectionObserver);

const FIRST_PAGE = ["a", "b"];

interface ListProps {
  initial: string[];
  total: number;
  loadPage: (offset: number) => Promise<string[]>;
}

function List({ initial, total, loadPage }: ListProps) {
  const { items, loading, hasMore, error, endRef, retry } = useInfiniteList(initial, total, loadPage);
  return (
    <>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
        {hasMore && <li ref={endRef} aria-hidden />}
      </ul>
      {loading && <p>Loading</p>}
      {error && <p role="alert">{error}</p>}
      {error && (
        <Button type="button" onClick={retry}>
          Retry
        </Button>
      )}
    </>
  );
}

describe("useInfiniteList", () => {
  it.each([
    { name: "loads the next page when the end scrolls into view", total: 3, want: ["a", "b", "c"], wantOffsets: [2] },
    { name: "loads nothing once every item is shown", total: 2, want: ["a", "b"], wantOffsets: [] },
  ])("$name", async ({ total, want, wantOffsets }) => {
    const loadPage = jest.fn().mockResolvedValue(["c"]);
    render(<List initial={FIRST_PAGE} total={total} loadPage={loadPage} />);

    await reachListEnd();

    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(want);
    expect(loadPage.mock.calls.map(([offset]) => offset)).toEqual(wantOffsets);
  });

  it("shows the error and stops loading when a page fails", async () => {
    const loadPage = jest.fn().mockRejectedValue(new Error("Network down"));
    render(<List initial={FIRST_PAGE} total={5} loadPage={loadPage} />);

    await reachListEnd();
    await reachListEnd();

    expect(screen.getByRole("alert")).toHaveTextContent("Network down");
    expect(loadPage).toHaveBeenCalledTimes(1);
  });

  it("drops loaded pages when a new first page arrives", async () => {
    const loadPage = jest.fn().mockResolvedValue(["c"]);
    const { rerender } = render(<List initial={FIRST_PAGE} total={3} loadPage={loadPage} />);
    await reachListEnd();

    rerender(<List initial={["x"]} total={1} loadPage={loadPage} />);

    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["x"]);
  });

  it("drops a page that lands after a new first page", async () => {
    let resolvePage: (page: string[]) => void = () => {};
    const loadPage = jest.fn(
      () =>
        new Promise<string[]>((resolve) => {
          resolvePage = resolve;
        }),
    );
    const { rerender } = render(<List initial={FIRST_PAGE} total={3} loadPage={loadPage} />);
    let landed: unknown;
    act(() => {
      landed = showListEnd();
    });

    rerender(<List initial={["x", "y"]} total={3} loadPage={loadPage} />);
    await act(async () => {
      resolvePage(["c"]);
      await landed;
    });

    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["x", "y"]);
  });

  it("stops paging when a page comes back empty", async () => {
    let resolvePage: (page: string[]) => void = () => {};
    const loadPage = jest.fn(
      () =>
        new Promise<string[]>((resolve) => {
          resolvePage = resolve;
        }),
    );
    render(<List initial={FIRST_PAGE} total={5} loadPage={loadPage} />);
    // Resolving in a later act lets the loading state render first, as a real request does.
    let landed: unknown;
    act(() => {
      landed = showListEnd();
    });
    await act(async () => {
      resolvePage([]);
      await landed;
    });

    act(() => {
      showListEnd();
    });

    expect(loadPage).toHaveBeenCalledTimes(1);
  });

  it("drops an error from a request for a replaced first page", async () => {
    let rejectPage: (error: Error) => void = () => {};
    const loadPage = jest.fn(
      () =>
        new Promise<string[]>((_, reject) => {
          rejectPage = reject;
        }),
    );
    const { rerender } = render(<List initial={FIRST_PAGE} total={3} loadPage={loadPage} />);
    let landed: unknown;
    act(() => {
      landed = showListEnd();
    });

    rerender(<List initial={["x", "y"]} total={3} loadPage={loadPage} />);
    await act(async () => {
      rejectPage(new Error("Network down"));
      await landed;
    });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("starts a new first page's load at once, and an older load can't end it", async () => {
    const resolvers: ((page: string[]) => void)[] = [];
    const loadPage = jest.fn(
      () =>
        new Promise<string[]>((resolve) => {
          resolvers.push(resolve);
        }),
    );
    const { rerender } = render(<List initial={FIRST_PAGE} total={3} loadPage={loadPage} />);
    let older: unknown;
    act(() => {
      older = showListEnd();
    });

    rerender(<List initial={["x", "y"]} total={3} loadPage={loadPage} />);
    act(() => {
      showListEnd();
    });
    await act(async () => {
      resolvers[0](["c"]);
      await older;
    });

    expect(loadPage).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Loading")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["x", "y"]);
  });

  it("retries a failed page at the same offset, keeping the rows already loaded", async () => {
    const loadPage = jest
      .fn()
      .mockResolvedValueOnce(["c"])
      .mockRejectedValueOnce(new Error("Network down"))
      .mockResolvedValueOnce(["d"]);
    render(<List initial={FIRST_PAGE} total={4} loadPage={loadPage} />);
    await reachListEnd();
    await reachListEnd();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await reachListEnd();

    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["a", "b", "c", "d"]);
    expect(loadPage.mock.calls.map(([offset]) => offset)).toEqual([2, 3, 3]);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
