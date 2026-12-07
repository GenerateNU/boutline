import { render, screen } from "@testing-library/react";

import type { EventResult } from "../_types/event-result";
import { RankingList } from "./ranking-list";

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
  it("shows the rating with its year only when there is one, the club or a fallback, and no links or buttons", () => {
    render(<RankingList results={RESULTS} />);

    expect(screen.getByText("A26")).toBeInTheDocument();
    expect(screen.getByText("B")).toBeInTheDocument();
    expect(screen.getByText(/Blades/)).toBeInTheDocument();
    expect(screen.getByText(/No club/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
