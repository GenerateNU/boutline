import { fireEvent, render, screen, within } from "@testing-library/react";

import { Button } from "@/components/primitives/button";
import { buildPool } from "@/features/pool/fixtures/build-pool";

import { buildPoolStageResult } from "../_fixtures/build-pool-stage-result";

import { PoolList } from "./pool-list";
import { PoolStageResults } from "./pool-stage-results";
import { PoolingSearchProvider } from "./pooling-search-provider";

jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

const RESULTS = [
  buildPoolStageResult({ competitor_id: "chen", place: 1, status: "advanced", victory_ratio: 1 }),
  buildPoolStageResult({
    competitor_id: "kowalski",
    place: 2,
    first_name: "Ethan",
    last_name: "Kowalski",
    club: null,
    status: "eliminated",
    victories: 1,
    victory_ratio: 1 / 3,
    touches_scored: 8,
    touches_received: 11,
    indicator: -3,
  }),
];

function rowTexts() {
  return within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell").map((cell) => cell.textContent));
}

describe("PoolStageResults", () => {
  it("lists each fencer's place, club, pool, status and stats in ranking order", () => {
    render(<PoolStageResults results={RESULTS} eventId="e1" />);

    expect(screen.getByRole("rowheader", { name: "Maya Chen Boston Fencing Club" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Ethan Kowalski" })).toBeInTheDocument();
    expect(rowTexts()).toEqual([
      ["1", "Boston Fencing Club", "1", "Advanced", "3", "1.00", "15", "6", "+9"],
      ["2", "", "1", "Eliminated", "1", "0.33", "8", "11", "-3"],
    ]);
  });

  it("draws the actions it is given above the table", () => {
    render(<PoolStageResults results={RESULTS} eventId="e1" actions={<Button>Confirm Pool Results</Button>} />);

    const confirm = screen.getByRole("button", { name: "Confirm Pool Results" });
    expect(confirm.compareDocumentPosition(screen.getByRole("table")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows only the statuses present in the legend", () => {
    render(<PoolStageResults results={[buildPoolStageResult({ status: "pending" })]} eventId="e1" />);

    const legend = screen.getByRole("list", { name: "Status legend" });
    expect(within(legend).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Pending"]);
  });

  it("narrows the table to fencers matching the search", () => {
    render(<PoolStageResults results={RESULTS} eventId="e1" />);

    fireEvent.change(screen.getByRole("searchbox", { name: "Search pool results" }), {
      target: { value: "kowal" },
    });

    expect(rowTexts()).toEqual([["2", "", "1", "Eliminated", "1", "0.33", "8", "11", "-3"]]);
  });

  it("shares its search with the pool list on the same page, but not its filters", () => {
    const pools = [buildPool({ number: 1, fencers: [["Priya", "Patel", "Cambridge FC"]] })];
    const resultsView = (
      <PoolingSearchProvider eventId="e1">
        <PoolStageResults results={RESULTS} eventId="e1" />
      </PoolingSearchProvider>
    );
    const poolsView = (
      <PoolingSearchProvider eventId="e1">
        <PoolList pools={pools} poolingPath="/tournaments/t/events/e1/pooling" event={{ tournamentId: "t", eventId: "e1" }} />
      </PoolingSearchProvider>
    );

    const { rerender, unmount } = render(resultsView);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search pool results" }), {
      target: { value: "cambridge" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Filter pool results" }));
    const sheet = screen.getByRole("dialog", { name: "Filter" });
    fireEvent.click(within(sheet).getByRole("radio", { name: "Eliminated" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Show results" }));

    rerender(poolsView);
    const poolSearch = screen.getByRole("searchbox", { name: "Search fencers or clubs" });
    expect(poolSearch).toHaveValue("cambridge");
    fireEvent.change(poolSearch, { target: { value: "kowal" } });

    rerender(resultsView);
    expect(screen.getByRole("searchbox", { name: "Search pool results" })).toHaveValue("kowal");
    expect(screen.getByRole("button", { name: "Filter pool results" })).toBeInTheDocument();

    // Leaving the page drops the search, so the next visit starts empty.
    unmount();
    render(resultsView);
    expect(screen.getByRole("searchbox", { name: "Search pool results" })).toHaveValue("");
  });

  it.each([
    { name: "no results yet", results: [], search: "", want: "No pool results yet." },
    { name: "a search with no match", results: RESULTS, search: "zzz", want: "No fencers match your search or filters." },
  ])("says so when there are $name", ({ results, search, want }) => {
    render(<PoolStageResults results={results} eventId="e1" />);

    fireEvent.change(screen.getByRole("searchbox", { name: "Search pool results" }), {
      target: { value: search },
    });

    expect(screen.getByText(want)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
