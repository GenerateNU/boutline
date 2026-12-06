import { render, screen } from "@testing-library/react";

import { installFakeIntersectionObserver, reachListEnd } from "@/lib/hooks/fixtures/fake-intersection-observer";
import { apiRequest } from "@/services/api-request";

import type { EventResult } from "../_types/event-result";
import { RankingList } from "./ranking-list";

jest.mock("../../../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

const RESULTS: EventResult[] = [
  {
    place: 1,
    competitor_id: "c1",
    first_name: "Ada",
    last_name: "Lovelace",
    club: "Blades",
    rating: "A",
    rating_year: 26,
    decided_by: "direct_elimination",
  },
  {
    place: 2,
    competitor_id: "c2",
    first_name: "Bo",
    last_name: "Chen",
    club: null,
    rating: "B",
    rating_year: null,
    decided_by: "pool",
  },
];

describe("RankingList", () => {
  beforeAll(installFakeIntersectionObserver);

  beforeEach(() => {
    apiRequestMock.mockReset();
  });

  it("shows the rating with its year only when there is one, the club or a fallback, and no links or buttons", () => {
    render(<RankingList results={RESULTS} total={2} pageSize={20} eventId="e1" />);

    expect(screen.getByText("A26")).toBeInTheDocument();
    expect(screen.getByText("B")).toBeInTheDocument();
    expect(screen.getByText(/Blades/)).toBeInTheDocument();
    expect(screen.getByText(/No club/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("loads the next page as the end scrolls into view", async () => {
    apiRequestMock.mockResolvedValue({ data: [RESULTS[1]], total: 2, limit: 1, offset: 1 });
    render(<RankingList results={[RESULTS[0]]} total={2} pageSize={1} eventId="e1" />);

    await reachListEnd();

    expect(apiRequestMock).toHaveBeenCalledWith("/events/e1/results?limit=1&offset=1");
    expect(screen.getByText("Bo Chen")).toBeInTheDocument();
    expect(screen.getByText("All 2 fencers shown")).toBeInTheDocument();
  });
});
