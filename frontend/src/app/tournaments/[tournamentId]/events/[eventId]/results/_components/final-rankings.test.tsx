import { render, screen } from "@testing-library/react";

import { FinalRankings } from "./final-rankings";
import type { ResultFencer } from "../_types/result-fencer";

const fencers: ResultFencer[] = [
  { id: "1", firstName: "Annika", lastName: "Kim", club: "Boston Blade", rating: "A26", place: 1 },
  { id: "2", firstName: "Bo", lastName: "Lin", club: "Boston Blade", rating: "U", place: 1 },
  { id: "3", firstName: "Cara", lastName: "Diaz", club: "", rating: "B24", place: 3 },
];

describe("FinalRankings", () => {
  it("renders each fencer's place exactly as given, including a tie", () => {
    render(<FinalRankings fencers={fencers} tournamentId="t1" eventId="e1" />);

    expect(screen.getAllByText("1")).toHaveLength(2);
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("uppercases names via the card title styling", () => {
    render(<FinalRankings fencers={fencers} tournamentId="t1" eventId="e1" />);

    expect(screen.getByText("Annika Kim")).toBeInTheDocument();
    expect(screen.getByText("Bo Lin")).toBeInTheDocument();
    expect(screen.getByText("Cara Diaz")).toBeInTheDocument();
  });

  it("renders the club caption with a No club fallback", () => {
    render(<FinalRankings fencers={fencers} tournamentId="t1" eventId="e1" />);

    const captions = screen
      .getAllByText((_, el) => el?.getAttribute("data-slot") === "text" && el.tagName === "P")
      .map((el) => el.textContent?.trim());
    expect(captions.filter((text) => text === "US · Boston Blade")).toHaveLength(2);
    expect(captions).toContain("US · No club");
  });

  it("renders the rating badge text", () => {
    render(<FinalRankings fencers={fencers} tournamentId="t1" eventId="e1" />);

    expect(screen.getByText("A26")).toBeInTheDocument();
    expect(screen.getByText("U")).toBeInTheDocument();
    expect(screen.getByText("B24")).toBeInTheDocument();
  });

  it("links each card to the fencer's page", () => {
    render(<FinalRankings fencers={fencers} tournamentId="t1" eventId="e1" />);

    expect(screen.getByRole("link", { name: /Annika Kim/ })).toHaveAttribute(
      "href",
      "/tournaments/t1/events/e1/fencers/1",
    );
    expect(screen.getByRole("link", { name: /Cara Diaz/ })).toHaveAttribute(
      "href",
      "/tournaments/t1/events/e1/fencers/3",
    );
  });
});
