import { fireEvent, render, screen } from "@testing-library/react";

import { fetchScoreHistory } from "@/features/scoring/services/fetch-score-history";

import { PINNED_STORAGE_KEY } from "@/features/pinning/lib/pinned-storage";

import { TableauBout } from "@/features/tableau/types/tableau";
import { BracketMatch } from "./bracket-match";

jest.mock("../../../../../../../features/scoring/services/fetch-score-history");

const fencer = (id: string, firstName: string) => ({
  id,
  firstName,
  lastName: "Fencer",
  club: "",
  seed: 1,
});

const bout = (
  status: TableauBout["status"],
  topScore?: number,
  bottomScore?: number,
  location?: string,
): TableauBout => ({
  id: "b-1",
  number: 1,
  status,
  location,
  top: fencer("t", "Maya"),
  bottom: fencer("b", "Kenji"),
  topScore,
  bottomScore,
});

function renderMatch(
  testBout: TableauBout,
  props: { dimmed?: boolean; matched?: boolean } = {},
) {
  render(
    <BracketMatch
      roundName="Table of 16"
      bout={testBout}
      event={{ tournamentId: "t1", eventId: "e1" }}
      dimmed={props.dimmed ?? false}
      matched={props.matched}
    />,
  );
}

// The card frame (border, background) also holds the pin's row.
function card() {
  return screen.getByRole("button", { name: /pin bout/i }).parentElement
    ?.parentElement;
}

function storedBouts() {
  return JSON.parse(window.sessionStorage.getItem(PINNED_STORAGE_KEY) ?? "{}")
    .bouts;
}

describe("BracketMatch", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    jest.mocked(fetchScoreHistory).mockResolvedValue([]);
  });

  it("shows a dash instead of a score for a bout that hasn't started", () => {
    renderMatch(bout("upcoming"));

    expect(screen.getAllByText("–")).toHaveLength(2);
  });

  it.each([
    { name: "its location", location: "Strip 3", want: "Strip 3" },
    { name: "TBA Location when it has none", location: undefined, want: "TBA Location" },
  ])("shows $name in the header", ({ location, want }) => {
    renderMatch(bout("upcoming", undefined, undefined, location));

    expect(card()).toHaveTextContent(want);
  });

  it("pins and unpins the bout with its event", () => {
    renderMatch(bout("ended", 15, 11));

    fireEvent.click(screen.getByRole("button", { name: "Pin bout" }));

    expect(
      screen.getByRole("button", { name: "Unpin bout" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(storedBouts()).toEqual([
      { tournamentId: "t1", eventId: "e1", id: "b-1" },
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Unpin bout" }));

    expect(screen.getByRole("button", { name: "Pin bout" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(storedBouts()).toEqual([]);
  });

  it("opens the bout detail when the card is pressed, but not when the pin is", async () => {
    renderMatch(bout("ended", 15, 11));

    fireEvent.click(screen.getByRole("button", { name: "Pin bout" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Score history, Maya Fencer vs Kenji Fencer" }),
    );
    expect(await screen.findByRole("dialog")).toHaveTextContent("Table of 16, bout 1");
  });

  it("doesn't link anywhere", () => {
    renderMatch(bout("ended", 15, 11));

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
