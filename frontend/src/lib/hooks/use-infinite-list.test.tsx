import { act, render, screen } from "@testing-library/react";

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
  const { items, hasMore, error, endRef } = useInfiniteList(initial, total, loadPage);
  return (
    <>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
        {hasMore && <li ref={endRef} aria-hidden />}
      </ul>
      {error && <p role="alert">{error}</p>}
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
});
