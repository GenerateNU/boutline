import { render, screen } from "@testing-library/react";

import { DashboardTabNav } from "./dashboard-tab-nav";

const BASE = "/admin/tournaments/t1";
let mockPathname = BASE;

jest.mock("next/navigation", () => ({
  useParams: () => ({ tournamentId: "t1" }),
  usePathname: () => mockPathname,
}));

describe("DashboardTabNav", () => {
  it.each([
    [`${BASE}/events`, "Events"],
    [`${BASE}/fencers`, "Fencers"],
    [`${BASE}/referees`, "Referees"],
    [`${BASE}/settings`, "Settings"],
  ])("%s marks %s current", (pathname, label) => {
    mockPathname = pathname;
    render(<DashboardTabNav />);

    const current = screen.getAllByRole("link").filter((l) => l.getAttribute("aria-current") === "page");
    expect(current.map((l) => l.textContent)).toEqual([label]);
  });
});
