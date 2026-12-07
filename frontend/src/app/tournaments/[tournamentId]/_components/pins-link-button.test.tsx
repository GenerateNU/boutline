import { render, screen } from "@testing-library/react";
import { usePathname, useSearchParams } from "next/navigation";

import { PinsLinkButton } from "@/app/tournaments/[tournamentId]/_components/pins-link-button";

jest.mock("next/navigation", () => ({ usePathname: jest.fn(), useSearchParams: jest.fn() }));

describe("PinsLinkButton", () => {
  it.each([
    { name: "overview", pathname: "/tournaments/t1", query: "", href: "/pinned?tournamentId=t1&from=%2Ftournaments%2Ft1" },
    {
      name: "event fencers with a query",
      pathname: "/tournaments/t1/events/e1/fencers",
      query: "club=c1",
      href: "/pinned?tournamentId=t1&from=%2Ftournaments%2Ft1%2Fevents%2Fe1%2Ffencers%3Fclub%3Dc1",
    },
    { name: "referee screen", pathname: "/tournaments/t1/events/e1/bout/b1/referee", query: "", href: null },
  ])("$name", ({ pathname, query, href }) => {
    jest.mocked(usePathname).mockReturnValue(pathname);
    jest.mocked(useSearchParams).mockReturnValue(new URLSearchParams(query) as never);
    render(<PinsLinkButton tournamentId="t1" />);

    const link = screen.queryByRole("link", { name: "Pinned" });
    if (href) {
      expect(link).toHaveAttribute("href", href);
    } else {
      expect(link).toBeNull();
    }
  });
});
