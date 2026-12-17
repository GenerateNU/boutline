import { fireEvent, render, screen, within } from "@testing-library/react";

import { installFakeIntersectionObserver } from "@/hooks/fixtures/fake-intersection-observer";
import { Tableau } from "@/features/tableau/types/tableau";
import { TableauView } from "@/features/tableau/components/tableau-view";
import { TableauSkeleton } from "./tableau-skeleton";

jest.mock("next/navigation", () => ({
  useParams: () => ({ tournamentId: "t-1", eventId: "e-1" }),
  useSearchParams: () => new URLSearchParams(),
}));

const fencer = (id: string, firstName: string) => ({ id, firstName, lastName: "Fencer", club: "", seed: 1 });

const TABLEAU: Tableau = {
  rounds: [
    {
      id: "4",
      size: 4,
      name: "Semi-finals",
      boutName: "Semi-final",
      bouts: [
        { id: "b-1", number: 1, status: "ended", top: fencer("a", "Maya"), bottom: fencer("b", "Kenji") },
        { id: "b-2", number: 2, status: "ended", top: fencer("c", "Ana"), bottom: fencer("d", "Luca") },
      ],
    },
    {
      id: "2",
      size: 2,
      name: "Finals",
      boutName: "Final",
      bouts: [{ id: "b-3", number: 1, status: "upcoming", top: fencer("a", "Maya"), bottom: fencer("c", "Ana") }],
    },
  ],
};

function searchbox() {
  return screen.getByRole("textbox", { name: "Search fencers or clubs" });
}

beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn();
  installFakeIntersectionObserver();
});

describe("TableauSkeleton", () => {
  it("carries the search and view into the loaded tableau, opening on the search's round", () => {
    const { rerender } = render(<TableauSkeleton />);
    fireEvent.change(searchbox(), { target: { value: "ana" } });
    fireEvent.click(screen.getByRole("button", { name: "Show as list" }));

    rerender(<TableauView tableau={TABLEAU} event={{ tournamentId: "t-1", eventId: "e-1" }} />);

    expect(searchbox()).toHaveValue("ana");
    expect(screen.getByRole("button", { name: "Show as bracket" })).toBeInTheDocument();
    const rounds = screen.getByRole("group", { name: "Rounds" });
    expect(within(rounds).getByRole("button", { name: "Finals" })).toHaveAttribute("aria-pressed", "true");
  });
});
