import { render, screen } from "@testing-library/react";

import { TournamentListHeading } from "@/features/tournament/components/tournament-list-heading";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  usePathname: () => "/tournaments",
  useSearchParams: () => new URLSearchParams(),
}));

describe("TournamentListHeading", () => {
  it.each([
    { name: "no day", date: undefined, want: "All dates · Pick a day to see its schedule" },
    { name: "a picked day", date: "2026-12-05", want: "Saturday, December 5" },
  ])("captions $name", ({ date, want }) => {
    render(<TournamentListHeading date={date} />);

    expect(screen.getByRole("heading", { name: "Tournaments" })).toBeInTheDocument();
    expect(screen.getByText(want)).toBeInTheDocument();
  });
});
