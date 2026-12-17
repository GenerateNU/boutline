import { act, fireEvent, render, screen } from "@testing-library/react";

import { installFakeIntersectionObserver } from "@/hooks/fixtures/fake-intersection-observer";
import type { Tableau } from "@/features/tableau/types/tableau";
import { fetchTableau } from "@/features/tableau/services/fetch-tableau";
import { TableauSkeleton } from "./tableau-skeleton";
import { TableauView } from "./tableau-view";

jest.mock("../services/fetch-tableau", () => ({ fetchTableau: jest.fn() }));

let searchParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useParams: () => ({ tournamentId: "t-1", eventId: "e-1" }),
  useSearchParams: () => searchParams,
}));

const fencer = (id: string, firstName: string) => ({
  id,
  firstName,
  lastName: "Fencer",
  club: "",
  seed: 1,
});

const TABLEAU: Tableau = {
  rounds: [
    {
      id: "4",
      size: 4,
      name: "Semi-finals",
      boutName: "Semi-final",
      bouts: [
        {
          id: "b-1",
          number: 1,
          status: "upcoming",
          top: fencer("a", "Maya"),
          bottom: fencer("b", "Kenji"),
        },
        {
          id: "b-2",
          number: 2,
          status: "upcoming",
          top: fencer("c", "Ana"),
          bottom: fencer("d", "Luca"),
        },
      ],
    },
    { id: "2", size: 2, name: "Finals", boutName: "Final", bouts: [] },
  ],
};

const EVENT = { tournamentId: "t-1", eventId: "e-1" };

const renderView = (value: Tableau = TABLEAU) =>
  render(<TableauView tableau={value} event={EVENT} />);

const storedTableaus = () =>
  JSON.parse(sessionStorage.getItem("boutline:pinned") ?? "{}").tableaus;

beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn();
  installFakeIntersectionObserver();
});

beforeEach(() => {
  sessionStorage.clear();
});

describe("TableauView", () => {
  it("pins and unpins the tableau", () => {
    renderView();

    fireEvent.click(screen.getByRole("button", { name: "Pin tableau" }));
    expect(screen.getByRole("button", { name: "Unpin tableau" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(storedTableaus()).toEqual([EVENT]);

    fireEvent.click(screen.getByRole("button", { name: "Unpin tableau" }));
    expect(screen.getByRole("button", { name: "Pin tableau" })).toBeInTheDocument();
    expect(storedTableaus()).toEqual([]);
  });

  it("offers no pin before the tableau is drawn", () => {
    renderView({ rounds: [] });

    expect(screen.queryByRole("button", { name: "Pin tableau" })).not.toBeInTheDocument();
  });

  it("says so when the tableau hasn't been drawn", () => {
    renderView({ rounds: [] });

    expect(
      screen.getByText("The tableau hasn't been drawn yet."),
    ).toBeInTheDocument();
  });

  it("starts on the bracket and switches to the list and back", () => {
    renderView();

    expect(screen.getByLabelText("Semi-finals")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show as list" }));
    expect(screen.queryByLabelText("Semi-finals")).not.toBeInTheDocument();
    expect(screen.getByText("Semi-final 1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show as bracket" }));
    expect(screen.getByLabelText("Semi-finals")).toBeInTheDocument();
  });

  it("filters the list by search text", () => {
    renderView();
    fireEvent.click(screen.getByRole("button", { name: "Show as list" }));

    fireEvent.change(
      screen.getByRole("textbox", { name: "Search fencers or clubs" }),
      {
        target: { value: "luca" },
      },
    );

    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText("Semi-final 2")).toBeInTheDocument();
  });

  it("fills the search from a linked ?q= and filters to it", () => {
    searchParams = new URLSearchParams({ q: "Luca Fencer" });
    renderView();
    searchParams = new URLSearchParams();
    fireEvent.click(screen.getByRole("button", { name: "Show as list" }));

    expect(screen.getByRole("textbox", { name: "Search fencers or clubs" })).toHaveValue("Luca Fencer");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText("Semi-final 2")).toBeInTheDocument();
  });

  it.each([
    { name: "keeps a linked ?q= the loading screen left alone", typed: undefined, want: "Luca Fencer" },
    { name: "keeps a search cleared while loading", typed: "", want: "" },
    { name: "keeps a search typed while loading", typed: "maya", want: "maya" },
  ])("$name", ({ typed, want }) => {
    searchParams = new URLSearchParams({ q: "Luca Fencer" });
    render(<TableauSkeleton />);
    if (typed !== undefined) {
      fireEvent.change(screen.getByRole("textbox", { name: "Search fencers or clubs" }), { target: { value: typed } });
    }
    renderView();
    searchParams = new URLSearchParams();

    expect(screen.getAllByRole("textbox", { name: "Search fencers or clubs" }).at(-1)).toHaveValue(want);
  });

  it("clears the search with the clear button", () => {
    renderView();
    const input = screen.getByRole("textbox", {
      name: "Search fencers or clubs",
    });
    expect(
      screen.queryByRole("button", { name: "Clear search" }),
    ).not.toBeInTheDocument();

    fireEvent.change(input, { target: { value: "luca" } });
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));

    expect(input).toHaveValue("");
    expect(
      screen.queryByRole("button", { name: "Clear search" }),
    ).not.toBeInTheDocument();
  });

  it("shows the picked round in the list", () => {
    renderView();
    fireEvent.click(screen.getByRole("button", { name: "Show as list" }));

    fireEvent.click(screen.getByRole("button", { name: "Finals" }));

    expect(screen.getByText("No bouts in this round yet.")).toBeInTheDocument();
  });

  it("replaces bouts in place on a poll and shows when it updated", async () => {
    jest.useFakeTimers();
    const polled: Tableau = {
      rounds: [
        {
          ...TABLEAU.rounds[0],
          bouts: [{ ...TABLEAU.rounds[0].bouts[0], top: fencer("a", "Maia") }, TABLEAU.rounds[0].bouts[1]],
        },
        TABLEAU.rounds[1],
      ],
    };
    jest.mocked(fetchTableau).mockResolvedValue(polled);
    try {
      renderView();
      fireEvent.click(screen.getByRole("button", { name: "Show as list" }));
      expect(screen.getByText("Maya Fencer")).toBeInTheDocument();

      await act(async () => {
        await jest.advanceTimersByTimeAsync(10_000);
      });

      expect(screen.getByText("Maia Fencer")).toBeInTheDocument();
      expect(screen.queryByText("Maya Fencer")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Show as bracket" })).toBeInTheDocument();
      expect(screen.getByText("Updated just now")).toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });
});
