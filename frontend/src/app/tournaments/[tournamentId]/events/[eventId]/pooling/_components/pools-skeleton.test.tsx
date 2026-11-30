import { fireEvent, render, screen, within } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";

import { PoolList } from "./pool-list";
import { PoolsSkeleton } from "./pools-skeleton";

jest.mock("next/navigation", () => ({
  useParams: () => ({ tournamentId: "t", eventId: "e" }),
}));

const POOLS = [
  buildPool({ number: 1, strip: "Strip 3", status: "active", fencers: [["Yan", "Wang", "New York Fencers Club"]] }),
  buildPool({ number: 2, strip: "Strip 4", status: "ended", fencers: [["Maya", "Chen", "Boston Fencing Club"]] }),
];
const EVENT = { tournamentId: "t", eventId: "e" };

function poolList() {
  return <PoolList pools={POOLS} poolingPath="/tournaments/t/events/e/pooling" event={EVENT} />;
}

function titles(): string[] {
  return screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent ?? "");
}

function searchbox() {
  return screen.getByRole("searchbox", { name: "Search fencers or clubs" });
}

describe("PoolsSkeleton", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("carries a search typed while loading into the loaded pools", () => {
    const { rerender } = render(<PoolsSkeleton />);
    fireEvent.change(searchbox(), { target: { value: "maya" } });

    rerender(poolList());

    expect(searchbox()).toHaveValue("maya");
    expect(titles()).toEqual(["Pool 2 · Strip 4"]);
  });

  it("carries a filter applied while loading into the loaded pools", () => {
    const { rerender } = render(<PoolsSkeleton />);
    fireEvent.click(screen.getByRole("button", { name: "Filter pools" }));
    const sheet = screen.getByRole("dialog", { name: "Filter" });
    fireEvent.click(within(sheet).getByRole("radio", { name: "Completed" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Show pools" }));

    rerender(poolList());

    expect(screen.getByRole("button", { name: "Filter pools (filters applied)" })).toBeInTheDocument();
    expect(titles()).toEqual(["Pool 2 · Strip 4"]);
  });

  it("starts the next load unfiltered once a loading screen leaves without its pools", () => {
    const { unmount } = render(<PoolsSkeleton />);
    fireEvent.click(screen.getByRole("button", { name: "Filter pools" }));
    const sheet = screen.getByRole("dialog", { name: "Filter" });
    fireEvent.click(within(sheet).getByRole("radio", { name: "Completed" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Show pools" }));
    unmount();

    render(poolList());

    expect(screen.getByRole("button", { name: "Filter pools" })).toBeInTheDocument();
    expect(titles()).toEqual(["Pool 1 · Strip 3", "Pool 2 · Strip 4"]);
  });
});
