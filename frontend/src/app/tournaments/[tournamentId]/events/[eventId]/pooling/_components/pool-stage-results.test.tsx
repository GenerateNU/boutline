import { act, fireEvent, render, screen, within } from "@testing-library/react";

import { installFakeIntersectionObserver, reachListEnd } from "@/lib/hooks/fixtures/fake-intersection-observer";
import { apiRequest } from "@/services/api-request";

import { buildPoolStageResult } from "../_fixtures/build-pool-stage-result";
import { PoolStageResult, PoolStageResultList, PoolStageResultOptions } from "../_types/pool-stage-result";

import { PoolStageResults } from "./pool-stage-results";

jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

const OPTIONS: PoolStageResultOptions = { statuses: ["pending", "advanced", "eliminated"], pool_numbers: [1, 2] };

const CHEN = buildPoolStageResult({ competitor_id: "chen", place: 1, status: "advanced", victory_ratio: 1 });
const KOWALSKI = buildPoolStageResult({
  competitor_id: "kowalski",
  place: 2,
  first_name: "Ethan",
  last_name: "Kowalski",
  club: null,
  pool_number: 2,
  status: "eliminated",
  victories: 1,
  victory_ratio: 1 / 3,
  touches_scored: 8,
  touches_received: 11,
  indicator: -3,
});

function list(data: PoolStageResult[], total = data.length, offset = 0): PoolStageResultList {
  return { data, total, limit: 50, offset, options: OPTIONS };
}

function rowTexts() {
  return within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell").map((cell) => cell.textContent));
}

async function search(value: string) {
  fireEvent.change(screen.getByRole("searchbox", { name: "Search pool results" }), { target: { value } });
  await act(async () => {
    await jest.advanceTimersByTimeAsync(300);
  });
}

describe("PoolStageResults", () => {
  beforeAll(installFakeIntersectionObserver);

  beforeEach(() => {
    jest.useFakeTimers();
    apiRequestMock.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders the seeded page with each fencer's place, club, pool, status and stats", () => {
    render(<PoolStageResults initial={list([CHEN, KOWALSKI])} eventId="e1" />);

    expect(screen.getByRole("rowheader", { name: "Maya Chen Boston Fencing Club" })).toBeInTheDocument();
    expect(rowTexts()).toEqual([
      ["1", "Boston Fencing Club", "1", "Advanced", "3", "1.00", "15", "6", "+9"],
      ["2", "", "2", "Eliminated", "1", "0.33", "8", "11", "-3"],
    ]);
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it("takes the legend and filter choices from the options, not the rows", () => {
    render(<PoolStageResults initial={list([CHEN])} eventId="e1" />);

    const legend = screen.getByRole("list", { name: "Status legend" });
    expect(within(legend).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Pending",
      "Advanced",
      "Eliminated",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Filter pool results" }));
    const sheet = screen.getByRole("dialog", { name: "Filter" });
    expect(within(sheet).getByRole("radio", { name: "Pending" })).toBeInTheDocument();
    expect(within(sheet).getByRole("radio", { name: "Pool 2" })).toBeInTheDocument();
  });

  it("sends the search once typing settles and shows the returned rows", async () => {
    apiRequestMock.mockResolvedValue(list([KOWALSKI]));
    render(<PoolStageResults initial={list([CHEN, KOWALSKI])} eventId="e1" />);

    fireEvent.change(screen.getByRole("searchbox", { name: "Search pool results" }), {
      target: { value: "kowal" },
    });
    expect(apiRequestMock).not.toHaveBeenCalled();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(300);
    });

    expect(apiRequestMock).toHaveBeenCalledWith("/events/e1/pool-stage-results?q=kowal&limit=50&offset=0");
    expect(rowTexts()).toEqual([["2", "", "2", "Eliminated", "1", "0.33", "8", "11", "-3"]]);
  });

  it("sends the status and pool filters straight away", async () => {
    apiRequestMock.mockResolvedValue(list([KOWALSKI]));
    render(<PoolStageResults initial={list([CHEN, KOWALSKI])} eventId="e1" />);

    fireEvent.click(screen.getByRole("button", { name: "Filter pool results" }));
    const sheet = screen.getByRole("dialog", { name: "Filter" });
    fireEvent.click(within(sheet).getByRole("radio", { name: "Eliminated" }));
    fireEvent.click(within(sheet).getByRole("radio", { name: "Pool 2" }));
    await act(async () => {
      fireEvent.click(within(sheet).getByRole("button", { name: "Show results" }));
    });

    expect(apiRequestMock).toHaveBeenCalledWith(
      "/events/e1/pool-stage-results?status=eliminated&pool=2&limit=50&offset=0",
    );
    expect(rowTexts()).toHaveLength(1);
  });

  it("shows applied filters as pills, and removing one refetches without it", async () => {
    apiRequestMock.mockResolvedValue(list([KOWALSKI]));
    render(<PoolStageResults initial={list([CHEN, KOWALSKI])} eventId="e1" />);
    fireEvent.click(screen.getByRole("button", { name: "Filter pool results" }));
    const sheet = screen.getByRole("dialog", { name: "Filter" });
    fireEvent.click(within(sheet).getByRole("radio", { name: "Eliminated" }));
    fireEvent.click(within(sheet).getByRole("radio", { name: "Pool 2" }));
    await act(async () => {
      fireEvent.click(within(sheet).getByRole("button", { name: "Show results" }));
    });
    const pills = () => within(screen.getByRole("list", { name: "Active filters" })).getAllByRole("listitem");
    expect(pills().map((pill) => pill.textContent)).toEqual(["Status: Eliminated", "Pool: 2"]);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Remove Pool: 2" }));
    });

    expect(apiRequestMock).toHaveBeenLastCalledWith("/events/e1/pool-stage-results?status=eliminated&limit=50&offset=0");
    expect(pills().map((pill) => pill.textContent)).toEqual(["Status: Eliminated"]);
  });

  it("loads the next page with the same query when the end scrolls into view", async () => {
    apiRequestMock.mockResolvedValueOnce(list([CHEN], 2)).mockResolvedValueOnce(list([KOWALSKI], 2, 1));
    render(<PoolStageResults initial={list([CHEN], 2)} eventId="e1" />);

    await search("e");
    await reachListEnd();

    expect(apiRequestMock).toHaveBeenLastCalledWith("/events/e1/pool-stage-results?q=e&limit=50&offset=1");
    expect(rowTexts().map((row) => row[0])).toEqual(["1", "2"]);
    expect(screen.getByText("All 2 fencers shown")).toBeInTheDocument();
  });

  it("offers filter options from the newly fetched page", async () => {
    const initial: PoolStageResultList = {
      ...list([CHEN]),
      options: { statuses: ["pending"], pool_numbers: [1] },
    };
    apiRequestMock.mockResolvedValue(list([KOWALSKI]));
    render(<PoolStageResults initial={initial} eventId="e1" />);

    await search("kowal");
    fireEvent.click(screen.getByRole("button", { name: "Filter pool results" }));

    const sheet = screen.getByRole("dialog", { name: "Filter" });
    expect(within(sheet).getByRole("radio", { name: "Advanced" })).toBeInTheDocument();
  });

  it("renders a fencer once when a later page repeats them", async () => {
    apiRequestMock.mockResolvedValueOnce(list([CHEN], 3)).mockResolvedValueOnce(list([CHEN, KOWALSKI], 3, 1));
    render(<PoolStageResults initial={list([CHEN], 3)} eventId="e1" />);

    await search("e");
    await reachListEnd();

    expect(rowTexts().map((row) => row[0])).toEqual(["1", "2"]);
    expect(screen.getByText("All 2 fencers shown")).toBeInTheDocument();
  });

  it("keeps the current rows, marked busy, while a new query loads", async () => {
    let resolve: (value: PoolStageResultList) => void = () => {};
    apiRequestMock.mockReturnValueOnce(new Promise((done) => (resolve = done)));
    render(<PoolStageResults initial={list([CHEN, KOWALSKI])} eventId="e1" />);

    await search("kowal");

    expect(rowTexts()).toHaveLength(2);
    expect(screen.getByRole("table").closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading pool results")).toBeInTheDocument();

    await act(async () => resolve(list([KOWALSKI])));

    expect(rowTexts()).toHaveLength(1);
    expect(screen.getByRole("table").closest("[aria-busy]")).toHaveAttribute("aria-busy", "false");
    expect(screen.queryByText("Loading pool results")).not.toBeInTheDocument();
  });

  it("shows a retry when the first page of a query fails", async () => {
    apiRequestMock.mockRejectedValueOnce(new Error("Network down")).mockResolvedValueOnce(list([KOWALSKI]));
    render(<PoolStageResults initial={list([CHEN])} eventId="e1" />);

    await search("kowal");
    expect(screen.getByRole("alert")).toHaveTextContent("Network down");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    });
    expect(rowTexts()).toHaveLength(1);
  });

  it.each([
    { name: "no results yet", initial: list([]), search: "", want: "No pool results yet." },
    {
      name: "a search with no match",
      initial: list([CHEN]),
      search: "zzz",
      want: "No fencers match your search or filters.",
    },
  ])("says so when there are $name", async ({ initial, search: text, want }) => {
    apiRequestMock.mockResolvedValue(list([]));
    render(<PoolStageResults initial={initial} eventId="e1" />);

    if (text) {
      await search(text);
    }

    expect(screen.getByText(want)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
