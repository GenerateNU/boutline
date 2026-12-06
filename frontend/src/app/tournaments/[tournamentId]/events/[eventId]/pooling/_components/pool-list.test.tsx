import { act, configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";
import { PoolBoard, PoolBoardList } from "@/features/pool/types/pool-board";
import { installFakeIntersectionObserver, reachListEnd } from "@/lib/hooks/fixtures/fake-intersection-observer";
import { apiRequest } from "@/services/api-request";

import { PoolList } from "./pool-list";

jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

const POOL_1 = buildPool({
  number: 1,
  strip: "Strip 3",
  fencers: [
    ["Yan", "Wang", "New York Fencers Club"],
    ["Caitlin", "Lee", "New York Fencers Club"],
  ],
});
const POOL_2 = buildPool({
  number: 2,
  strip: "Strip 4",
  fencers: [
    ["Maya", "Chen", "Boston Fencing Club"],
    ["Priya", "Patel", "Cambridge FC"],
  ],
});
const POOL_3 = buildPool({ number: 3, strip: "Strip 5", fencers: [["Amara", "Okafor", "Cambridge FC"]] });
const POOL_9 = buildPool({ number: 9, strip: "Strip 9", fencers: [["Zoe", "Kim", "MIT Fencing"]] });

// Options come from the whole event, so they list people no loaded page shows.
const OPTIONS = {
  pool_numbers: [1, 2, 3, 9],
  fencers: ["Amara Okafor", "Caitlin Lee", "Maya Chen", "Priya Patel", "Yan Wang", "Zoe Kim"],
  clubs: ["Boston Fencing Club", "Cambridge FC", "MIT Fencing", "New York Fencers Club"],
};

const EVENT = { tournamentId: "t", eventId: "e" };
const PATH = "/tournaments/t/events/e/pooling";

function list(data: PoolBoard[], total = data.length): PoolBoardList {
  return { data, total, limit: 12, offset: 0, options: OPTIONS };
}

function renderList(initial = list([POOL_1, POOL_2])) {
  return render(<PoolList initial={initial} poolingPath={PATH} event={EVENT} />);
}

function titles(): string[] {
  return screen.queryAllByRole("heading", { level: 3 }).map((heading) => heading.textContent ?? "");
}

function searchbox() {
  return screen.getByRole("searchbox", { name: "Search fencers or clubs" });
}

function paths(): string[] {
  return apiRequestMock.mock.calls.map(([path]) => path);
}

function applyFilter(choose: (sheet: HTMLElement) => void) {
  fireEvent.click(screen.getByRole("button", { name: /^Filter pools/ }));
  const sheet = screen.getByRole("dialog", { name: "Filter" });
  choose(sheet);
  fireEvent.click(within(sheet).getByRole("button", { name: "Show pools" }));
}

function pin(title: string) {
  fireEvent.click(screen.getByRole("button", { name: `Pin ${title}` }));
}

function suggestions(group: string): string[] {
  const section = screen.queryByRole("region", { name: group });
  return section ? within(section).getAllByRole("button").map((button) => button.textContent ?? "") : [];
}

// Debounced requests plus sheet renders can exceed the 1s default on a busy machine.
beforeAll(() => {
  installFakeIntersectionObserver();
  configure({ asyncUtilTimeout: 4000 });
});

beforeEach(() => {
  apiRequestMock.mockReset();
  window.sessionStorage.clear();
});

describe("PoolList search suggestions", () => {
  it.each([
    { query: "", fencers: OPTIONS.fencers.slice(0, 5), clubs: OPTIONS.clubs },
    { query: "zoe", fencers: ["Zoe Kim"], clubs: [] },
    { query: "cambridge", fencers: [], clubs: ["Cambridge FC"] },
    { query: "zzz", fencers: [], clubs: [] },
  ])("takes '$query' suggestions from the options, not the loaded pools", ({ query, fencers, clubs }) => {
    renderList();
    act(() => searchbox().focus());
    fireEvent.change(searchbox(), { target: { value: query } });

    expect(suggestions("Fencers")).toEqual(fencers);
    expect(suggestions("Clubs")).toEqual(clubs);
  });
});

describe("PoolList query", () => {
  it("shows the first page without a request", () => {
    renderList();

    expect(titles()).toEqual(["Pool 1 · Strip 3", "Pool 2 · Strip 4"]);
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it("sends a debounced search and replaces the list with its results", async () => {
    apiRequestMock.mockResolvedValue(list([POOL_2]));
    renderList();

    fireEvent.change(searchbox(), { target: { value: "maya" } });
    expect(apiRequestMock).not.toHaveBeenCalled();

    await waitFor(() => expect(titles()).toEqual(["Pool 2 · Strip 4"]));
    expect(paths()).toEqual(["/pool-sheets?event_id=e&q=maya&limit=12&offset=0"]);
  });

  it.each([
    {
      case: "a status",
      choose: (sheet: HTMLElement) => fireEvent.click(within(sheet).getByRole("radio", { name: "Completed" })),
      path: "/pool-sheets?event_id=e&status=ended&limit=12&offset=0",
    },
    {
      case: "a pool number",
      choose: (sheet: HTMLElement) => fireEvent.click(within(sheet).getByRole("radio", { name: "Pool 3" })),
      path: "/pool-sheets?event_id=e&number=3&limit=12&offset=0",
    },
    {
      case: "a sort",
      choose: (sheet: HTMLElement) => fireEvent.click(within(sheet).getByRole("radio", { name: "Strip" })),
      path: "/pool-sheets?event_id=e&sort=strip&limit=12&offset=0",
    },
    {
      case: "a picked fencer",
      choose: (sheet: HTMLElement) => {
        fireEvent.change(within(sheet).getByRole("searchbox", { name: "Fencer" }), { target: { value: "zoe" } });
        fireEvent.click(within(sheet).getByRole("button", { name: "Zoe Kim" }));
      },
      path: "/pool-sheets?event_id=e&fencer=Zoe+Kim&limit=12&offset=0",
    },
    {
      case: "a picked club",
      choose: (sheet: HTMLElement) => {
        fireEvent.change(within(sheet).getByRole("searchbox", { name: "Club" }), { target: { value: "mit" } });
        fireEvent.click(within(sheet).getByRole("button", { name: "MIT Fencing" }));
      },
      path: "/pool-sheets?event_id=e&club=MIT+Fencing&limit=12&offset=0",
    },
  ])("sends $case at once and replaces the list", async ({ choose, path }) => {
    apiRequestMock.mockResolvedValue(list([POOL_3]));
    renderList();

    applyFilter(choose);

    await waitFor(() => expect(titles()).toEqual(["Pool 3 · Strip 5"]));
    expect(paths()).toEqual([path]);
  });

  it("flags applied filters and returns to the unfiltered list on Clear All", async () => {
    apiRequestMock.mockResolvedValueOnce(list([POOL_3])).mockResolvedValueOnce(list([POOL_1, POOL_2]));
    renderList();
    applyFilter((sheet) => fireEvent.click(within(sheet).getByRole("radio", { name: "Completed" })));
    await waitFor(() => expect(titles()).toEqual(["Pool 3 · Strip 5"]));
    expect(screen.getByRole("button", { name: "Filter pools (filters applied)" })).toHaveAttribute("aria-pressed", "true");

    applyFilter((sheet) => fireEvent.click(within(sheet).getByRole("button", { name: "Clear All" })));

    await waitFor(() => expect(titles()).toEqual(["Pool 1 · Strip 3", "Pool 2 · Strip 4"]));
    expect(paths()[1]).toBe("/pool-sheets?event_id=e&limit=12&offset=0");
  });

  it("shows applied filters as pills, and removing one refetches without it", async () => {
    apiRequestMock.mockResolvedValue(list([POOL_3]));
    renderList();
    applyFilter((sheet) => {
      fireEvent.click(within(sheet).getByRole("radio", { name: "Completed" }));
      fireEvent.click(within(sheet).getByRole("radio", { name: "Pool 3" }));
    });
    const pills = () => within(screen.getByRole("list", { name: "Active filters" })).getAllByRole("listitem");
    await waitFor(() => expect(pills().map((pill) => pill.textContent)).toEqual(["Status: Completed", "Pool: 3"]));

    fireEvent.click(screen.getByRole("button", { name: "Remove Status: Completed" }));

    await waitFor(() => expect(paths().at(-1)).toBe("/pool-sheets?event_id=e&number=3&limit=12&offset=0"));
    expect(pills().map((pill) => pill.textContent)).toEqual(["Pool: 3"]);
  });

  it("loads the next page with the query's params and closes the list", async () => {
    apiRequestMock.mockResolvedValueOnce(list([POOL_2], 2)).mockResolvedValueOnce(list([POOL_3], 2));
    renderList(list([POOL_1], 3));
    applyFilter((sheet) => fireEvent.click(within(sheet).getByRole("radio", { name: "Strip" })));
    await waitFor(() => expect(titles()).toEqual(["Pool 2 · Strip 4"]));
    apiRequestMock.mockResolvedValueOnce(list([POOL_3], 2));

    await reachListEnd();

    expect(paths().at(-1)).toBe("/pool-sheets?event_id=e&sort=strip&limit=12&offset=1");
    expect(titles()).toEqual(["Pool 2 · Strip 4", "Pool 3 · Strip 5"]);
    expect(screen.getByText("All 2 pools shown")).toBeInTheDocument();
  });

  it("offers filter options from the newly fetched page", async () => {
    apiRequestMock.mockResolvedValue({
      ...list([POOL_3]),
      options: { ...OPTIONS, fencers: ["Nia Fresh"] },
    });
    renderList();

    fireEvent.change(searchbox(), { target: { value: "nia" } });
    await waitFor(() => expect(titles()).toEqual(["Pool 3 · Strip 5"]));
    act(() => searchbox().focus());

    expect(suggestions("Fencers")).toEqual(["Nia Fresh"]);
  });

  it("keeps the current pools, marked busy, while a new query loads", async () => {
    let resolve: (value: PoolBoardList) => void = () => {};
    apiRequestMock.mockReturnValueOnce(new Promise((done) => (resolve = done)));
    renderList();

    applyFilter((sheet) => fireEvent.click(within(sheet).getByRole("radio", { name: "Completed" })));
    await waitFor(() => expect(apiRequestMock).toHaveBeenCalled());

    expect(titles()).toEqual(["Pool 1 · Strip 3", "Pool 2 · Strip 4"]);
    expect(screen.getByRole("list", { name: "Pools" }).closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading pools")).toBeInTheDocument();

    await act(async () => resolve(list([POOL_3])));

    expect(titles()).toEqual(["Pool 3 · Strip 5"]);
    expect(screen.getByRole("list", { name: "Pools" }).closest("[aria-busy]")).toHaveAttribute("aria-busy", "false");
    expect(screen.queryByText("Loading pools")).not.toBeInTheDocument();
  });

  it("retries a failed first page", async () => {
    apiRequestMock.mockRejectedValueOnce(new Error("Server down")).mockResolvedValueOnce(list([POOL_2]));
    renderList();

    fireEvent.change(searchbox(), { target: { value: "maya" } });

    expect(await screen.findByRole("alert")).toHaveTextContent("Server down");
    expect(titles()).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(titles()).toEqual(["Pool 2 · Strip 4"]));
  });
});

describe("PoolList empty states", () => {
  it.each([
    { case: "a search", search: "zzz", status: null, message: 'No pools match "zzz".' },
    { case: "filters", search: "", status: "Completed", message: "No pools match these filters." },
    { case: "both", search: "zzz", status: "Completed", message: 'No pools match "zzz" with these filters.' },
  ])("explains when $case match nothing", async ({ search, status, message }) => {
    apiRequestMock.mockResolvedValue(list([]));
    renderList();

    if (search) {
      fireEvent.change(searchbox(), { target: { value: search } });
    }
    if (status) {
      applyFilter((sheet) => fireEvent.click(within(sheet).getByRole("radio", { name: status })));
    }

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Pools" })).not.toBeInTheDocument();
  });

  it("says there are no pools yet for an empty event", () => {
    renderList(list([]));

    expect(screen.getByText("No pools yet.")).toBeInTheDocument();
  });
});

describe("PoolList pinned pools", () => {
  function pinStored(...ids: string[]) {
    const pools = ids.map((id) => ({ ...EVENT, id }));
    window.sessionStorage.setItem("boutline:pinned", JSON.stringify({ pools }));
  }

  it("leads with a pinned pool no loaded page has, then drops it on unpin", async () => {
    pinStored("pool-9");
    apiRequestMock.mockResolvedValue(list([POOL_9]));
    renderList(list([POOL_1, POOL_2], 3));

    await waitFor(() => expect(titles()).toEqual(["Pool 9 · Strip 9", "Pool 1 · Strip 3", "Pool 2 · Strip 4"]));
    expect(paths()).toEqual(["/pool-sheets?event_id=e&ids=pool-9&limit=1&offset=0"]);

    fireEvent.click(screen.getByRole("button", { name: "Unpin Pool 9 · Strip 9" }));

    await waitFor(() => expect(titles()).toEqual(["Pool 1 · Strip 3", "Pool 2 · Strip 4"]));
  });

  it("ignores pins from other events", () => {
    window.sessionStorage.setItem(
      "boutline:pinned",
      JSON.stringify({ pools: [{ tournamentId: "t", eventId: "other", id: "pool-9" }] }),
    );
    renderList();

    expect(titles()).toEqual(["Pool 1 · Strip 3", "Pool 2 · Strip 4"]);
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it("lists a pinned pool once when its page loads", async () => {
    pinStored("pool-9");
    apiRequestMock.mockResolvedValueOnce(list([POOL_9]));
    renderList(list([POOL_1], 2));
    await waitFor(() => expect(titles()).toHaveLength(2));
    apiRequestMock.mockResolvedValueOnce(list([POOL_9], 2));

    await reachListEnd();

    expect(titles()).toEqual(["Pool 9 · Strip 9", "Pool 1 · Strip 3"]);
  });

  it("pins a loaded pool to the top", async () => {
    apiRequestMock.mockResolvedValue(list([POOL_2]));
    renderList();

    pin("Pool 2 · Strip 4");

    await waitFor(() => expect(titles()).toEqual(["Pool 2 · Strip 4", "Pool 1 · Strip 3"]));
  });

  it("shows a retryable error when the pinned request fails, then the pinned pool", async () => {
    pinStored("pool-9");
    apiRequestMock.mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce(list([POOL_9]));
    renderList();

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load your pinned pools.");
    expect(titles()).toEqual(["Pool 1 · Strip 3", "Pool 2 · Strip 4"]);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(titles()).toEqual(["Pool 9 · Strip 9", "Pool 1 · Strip 3", "Pool 2 · Strip 4"]));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
