import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";
import { PoolBoard, PoolBoardList } from "@/features/pool/types/pool-board";
import { apiRequest } from "@/services/api-request";

import { PoolList } from "./pool-list";
import { PoolsSkeleton } from "./pools-skeleton";

jest.mock("next/navigation", () => ({
  useParams: () => ({ tournamentId: "t", eventId: "e" }),
  useRouter: () => ({ replace: jest.fn() }),
  usePathname: () => "/tournaments/t/events/e/pooling",
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

const POOL_1 = buildPool({ number: 1, strip: "Strip 3", fencers: [["Yan", "Wang", "New York Fencers Club"]] });
const POOL_2 = buildPool({ number: 2, strip: "Strip 4", status: "ended", fencers: [["Maya", "Chen", "Boston Fencing Club"]] });
const EVENT = { tournamentId: "t", eventId: "e" };

function list(data: PoolBoard[]): PoolBoardList {
  return {
    data,
    total: data.length,
    limit: 100,
    offset: 0,
    options: { pool_numbers: [1, 2], fencers: [], clubs: [] },
  };
}

function poolList() {
  return <PoolList initial={list([POOL_1, POOL_2])} poolingPath="/tournaments/t/events/e/pooling" event={EVENT} />;
}

function titles(): string[] {
  return screen.queryAllByRole("heading", { level: 3 }).map((heading) => heading.textContent ?? "");
}

function searchbox() {
  return screen.getByRole("searchbox", { name: "Search fencers or clubs" });
}

beforeEach(() => {
  apiRequestMock.mockReset();
});

describe("PoolsSkeleton", () => {
  it("carries a search typed while loading into the loaded pools' request", async () => {
    apiRequestMock.mockResolvedValue(list([POOL_2]));
    const { rerender } = render(<PoolsSkeleton />);
    fireEvent.change(searchbox(), { target: { value: "maya" } });

    rerender(poolList());

    expect(searchbox()).toHaveValue("maya");
    await waitFor(() => expect(titles()).toEqual(["Pool 2 · Strip 4"]));
    expect(apiRequestMock).toHaveBeenCalledWith("/pool-sheets?event_id=e&q=maya&limit=100&offset=0");
  });

  it("carries a filter applied while loading into the loaded pools' request", async () => {
    apiRequestMock.mockResolvedValue(list([POOL_2]));
    const { rerender } = render(<PoolsSkeleton />);
    fireEvent.click(screen.getByRole("button", { name: "Filter pools" }));
    const sheet = screen.getByRole("dialog", { name: "Filter" });
    fireEvent.click(within(sheet).getByRole("radio", { name: "Completed" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Show pools" }));

    rerender(poolList());

    expect(screen.getByRole("button", { name: "Filter pools (filters applied)" })).toBeInTheDocument();
    await waitFor(() => expect(titles()).toEqual(["Pool 2 · Strip 4"]));
    expect(apiRequestMock).toHaveBeenCalledWith("/pool-sheets?event_id=e&status=ended&limit=100&offset=0");
  });

  it("starts the next load empty once a loading screen leaves without its pools", () => {
    const { unmount } = render(<PoolsSkeleton />);
    fireEvent.change(searchbox(), { target: { value: "maya" } });
    unmount();

    render(poolList());

    expect(searchbox()).toHaveValue("");
    expect(titles()).toEqual(["Pool 1 · Strip 3", "Pool 2 · Strip 4"]);
    expect(apiRequestMock).not.toHaveBeenCalled();
  });
});
