import { fireEvent, render, screen, within } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";
import { PoolBoardList } from "@/features/pool/types/pool-board";
import { installFakeIntersectionObserver } from "@/lib/hooks/fixtures/fake-intersection-observer";
import { apiRequest } from "@/services/api-request";

import { buildPoolStageResult } from "../_fixtures/build-pool-stage-result";
import { PoolStageResultList } from "../_types/pool-stage-result";

import { PoolList } from "./pool-list";
import { PoolStageResults } from "./pool-stage-results";
import { PoolingSearchProvider } from "./pooling-search-provider";

jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: jest.fn() }),
  usePathname: () => "/tournaments/t/events/e1/pooling",
  useSearchParams: () => new URLSearchParams(),
}));

const apiRequestMock = jest.mocked(apiRequest);

const RESULTS: PoolStageResultList = {
  data: [buildPoolStageResult({ competitor_id: "chen", status: "advanced" })],
  options: { statuses: ["advanced", "eliminated"], pool_numbers: [1] },
};
const POOLS: PoolBoardList = {
  data: [buildPool({ number: 1, fencers: [["Priya", "Patel", "Cambridge FC"]] })],
  total: 1,
  limit: 12,
  offset: 0,
  options: { pool_numbers: [1], fencers: ["Priya Patel"], clubs: ["Cambridge FC"] },
};

const RESULTS_VIEW = (
  <PoolingSearchProvider eventId="e1">
    <PoolStageResults initial={RESULTS} eventId="e1" />
  </PoolingSearchProvider>
);
const POOLS_VIEW = (
  <PoolingSearchProvider eventId="e1">
    <PoolList initial={POOLS} poolingPath="/tournaments/t/events/e1/pooling" event={{ tournamentId: "t", eventId: "e1" }} />
  </PoolingSearchProvider>
);

describe("PoolingSearchProvider", () => {
  beforeAll(installFakeIntersectionObserver);

  beforeEach(() => {
    apiRequestMock.mockReset();
    apiRequestMock.mockImplementation(async (path: string) => (path.includes("pool-stage-results") ? RESULTS : POOLS));
  });

  it("shares the search between Pools and Pool Results, but not the filters", () => {
    const { rerender, unmount } = render(RESULTS_VIEW);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search pool results" }), {
      target: { value: "cambridge" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Filter pool results" }));
    const sheet = screen.getByRole("dialog", { name: "Filter" });
    fireEvent.click(within(sheet).getByRole("radio", { name: "Eliminated" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Show results" }));

    rerender(POOLS_VIEW);
    const poolSearch = screen.getByRole("searchbox", { name: "Search fencers or clubs" });
    expect(poolSearch).toHaveValue("cambridge");
    expect(screen.getByRole("button", { name: "Filter pools" })).toBeInTheDocument();
    fireEvent.change(poolSearch, { target: { value: "kowal" } });

    rerender(RESULTS_VIEW);
    expect(screen.getByRole("searchbox", { name: "Search pool results" })).toHaveValue("kowal");

    // Leaving the page drops the search.
    unmount();
    render(RESULTS_VIEW);
    expect(screen.getByRole("searchbox", { name: "Search pool results" })).toHaveValue("");
  });
});
