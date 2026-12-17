import { render, screen } from "@testing-library/react";

import type { TableauBout, TableauRound } from "@/features/tableau/types/tableau";
import { BracketRound } from "./bracket-round";

const fencer = (id: string, firstName: string) => ({
  id,
  firstName,
  lastName: "Fencer",
  club: "",
  seed: 1,
});

const bout = (number: number): TableauBout => ({
  id: `b-${number}`,
  number,
  status: "upcoming",
  top: fencer(`top-${number}`, `Maya ${number}`),
  bottom: fencer(`bottom-${number}`, "Kenji"),
});

const round = (size: number, bouts: TableauBout[]): TableauRound => ({
  id: String(size),
  size,
  name: "Table of 8",
  boutName: "Table of 8",
  bouts,
});

function renderRound(testRound: TableauRound) {
  render(
    <BracketRound
      round={testRound}
      isFirst={false}
      isLast={false}
      query=""
      event={{ tournamentId: "t1", eventId: "e1" }}
      ref={null}
    />,
  );
}

describe("BracketRound", () => {
  it("puts a lone bout in the slot matching its number, after placeholders", () => {
    renderRound(round(8, [bout(4)]));

    const placeholders = screen.getAllByRole("group", {
      name: "Bout to be announced",
    });
    const match = screen.getByText("Maya 4 Fencer");

    expect(placeholders).toHaveLength(3);
    expect(placeholders[2].compareDocumentPosition(match)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("shows the first bout when two share a number", () => {
    renderRound(
      round(2, [
        bout(1),
        { ...bout(1), id: "duplicate", top: fencer("d", "Ana") },
      ]),
    );

    expect(screen.getByText("Maya 1 Fencer")).toBeInTheDocument();
    expect(screen.queryByText("Ana Fencer")).not.toBeInTheDocument();
  });

  it("renders a placeholder for every slot of a round with no bouts", () => {
    renderRound(round(8, []));

    expect(
      screen.getAllByRole("group", { name: "Bout to be announced" }),
    ).toHaveLength(4);
  });
});
