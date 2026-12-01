import { fireEvent, render, screen } from "@testing-library/react";

import { TournamentList } from "@/features/tournament/components/tournament-list";
import type { Tournament } from "@/features/tournament/types/tournament";
import { installFakeIntersectionObserver, reachListEnd } from "@/lib/hooks/fixtures/fake-intersection-observer";
import { apiRequest } from "@/services/api-request";

jest.mock("../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

function tournament(id: string, name: string, startTime: string | null = null): Tournament {
  return {
    id,
    name,
    visibility: "public",
    code: "ABC123",
    status: "active",
    created_by: "u1",
    start_time: startTime,
    city: null,
    country: null,
    venue: null,
    latitude: null,
    longitude: null,
    locality: null,
    state_code: null,
    sanctioning_authority: null,
    started_at: null,
    completed_at: null,
    created_at: "2026-10-06T12:00:00Z",
    updated_at: "2026-10-06T12:00:00Z",
    role: null,
  };
}

describe("TournamentList", () => {
  beforeAll(installFakeIntersectionObserver);

  beforeEach(() => {
    apiRequestMock.mockReset();
  });

  it.each([
    {
      name: "public cards",
      admin: false,
      filters: { query: "open", status: "active" as const },
      wantPath: "/tournaments?limit=1&offset=1&q=open&status=active",
      wantHref: "/tournaments/t2",
    },
    {
      name: "the caller's own cards",
      admin: true,
      filters: { mine: true },
      wantPath: "/tournaments?limit=1&offset=1&mine=true",
      wantHref: "/admin/tournaments/t2",
    },
  ])("loads more $name with the same filters as the end scrolls into view", async ({ admin, filters, wantPath, wantHref }) => {
    apiRequestMock.mockResolvedValue({ data: [tournament("t2", "Boston Open")], total: 2, limit: 1, offset: 1 });
    render(
      <TournamentList tournaments={[tournament("t1", "Northeastern Open")]} total={2} pageSize={1} filters={filters} admin={admin} />,
    );

    await reachListEnd();

    expect(apiRequestMock).toHaveBeenCalledWith(wantPath);
    expect(screen.getByText("Northeastern Open")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Boston Open/ })).toHaveAttribute("href", wantHref);
    expect(screen.getByText("All 2 tournaments shown")).toBeInTheDocument();
  });

  it("shows why loading stopped when a page fails, and Try again loads it", async () => {
    apiRequestMock.mockRejectedValueOnce(new Error("Network down"));
    render(<TournamentList tournaments={[tournament("t1", "Northeastern Open")]} total={2} pageSize={1} filters={{}} />);

    await reachListEnd();
    expect(screen.getByRole("alert")).toHaveTextContent("Network down");

    apiRequestMock.mockResolvedValueOnce({ data: [tournament("t2", "Boston Open")], total: 2, limit: 1, offset: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await reachListEnd();

    expect(screen.getByText("Boston Open")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("groups a picked day's cards by start time, later pages included", async () => {
    apiRequestMock.mockResolvedValue({
      data: [tournament("t2", "Boston Open", "2026-10-05T13:00:00Z")],
      total: 2,
      limit: 1,
      offset: 1,
    });
    render(
      <TournamentList
        tournaments={[tournament("t1", "Northeastern Open", "2026-10-05T17:00:00Z")]}
        total={2}
        pageSize={1}
        filters={{ date: "2026-10-05", timeZone: "UTC" }}
      />,
    );

    await reachListEnd();

    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["1:00 PM", "5:00 PM"]);
  });

  // The server renders this before the page hydrates, so a slow load still shows
  // that more is coming at the end of the list.
  it.each([
    { name: "ends in a spinner while more are left", total: 2, want: true },
    { name: "ends plainly once every card is shown", total: 1, want: false },
  ])("$name, before anything loads", ({ total, want }) => {
    render(<TournamentList tournaments={[tournament("t1", "Northeastern Open")]} total={total} pageSize={1} filters={{}} />);

    expect(screen.queryByRole("status") !== null).toBe(want);
    // A list that never paged needs no line saying it's complete.
    expect(screen.queryByText(/shown$/)).not.toBeInTheDocument();
  });
});
