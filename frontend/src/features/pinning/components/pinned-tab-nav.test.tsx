import { render, screen } from "@testing-library/react";
import { usePathname, useSearchParams } from "next/navigation";

import { PinnedTabNav } from "@/features/pinning/components/pinned-tab-nav";

jest.mock("next/navigation", () => ({ usePathname: jest.fn(), useSearchParams: jest.fn() }));

const QUERY = "tournamentId=t1&from=%2Ftournaments%2Ft1";

describe("PinnedTabNav", () => {
  it.each([
    { name: "no tab", query: QUERY, current: "All" },
    { name: "a known tab", query: `${QUERY}&tab=pools`, current: "Pools" },
    { name: "an unknown tab", query: `${QUERY}&tab=referees`, current: "All" },
  ])("marks the current tab with $name", ({ query, current }) => {
    jest.mocked(usePathname).mockReturnValue("/pinned");
    jest.mocked(useSearchParams).mockReturnValue(new URLSearchParams(query) as never);
    render(<PinnedTabNav />);

    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "All",
      "Fencers",
      "Clubs",
      "Pools",
      "Tableaus",
      "Bouts",
    ]);
    expect(screen.getByRole("link", { current: "page" })).toHaveTextContent(current);
  });

  it("keeps the tournament and Back target on every tab", () => {
    jest.mocked(usePathname).mockReturnValue("/pinned");
    jest.mocked(useSearchParams).mockReturnValue(new URLSearchParams(`${QUERY}&tab=clubs`) as never);
    render(<PinnedTabNav />);

    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute("href", `/pinned?${QUERY}`);
    expect(screen.getByRole("link", { name: "Tableaus" })).toHaveAttribute("href", `/pinned?${QUERY}&tab=tableaus`);
  });
});
