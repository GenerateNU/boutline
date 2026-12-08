import { render, screen } from "@testing-library/react";

import type { TableauBout } from "../../_types/tableau";
import { BoutCard } from "./bout-card";

const fencer = (id: string, firstName: string) => ({
  id,
  firstName,
  lastName: "Fencer",
  club: "Club",
  seed: 1,
});

const bout = (
  status: TableauBout["status"],
  topScore?: number,
  bottomScore?: number,
): TableauBout => ({
  id: "b-1",
  number: 1,
  status,
  top: fencer("t", "Maya"),
  bottom: fencer("b", "Kenji"),
  topScore,
  bottomScore,
});

function renderCard(testBout: TableauBout, nextLabel?: string) {
  render(
    <BoutCard
      bout={testBout}
      title="Bout 1"
      nextLabel={nextLabel}
    />,
  );
}

describe("BoutCard", () => {
  it("shows the title, both fencers and the bout the winner feeds into", () => {
    renderCard(bout("upcoming"), "Final");

    expect(screen.getByText("Bout 1")).toBeInTheDocument();
    expect(screen.getByText("Maya Fencer")).toBeInTheDocument();
    expect(screen.getByText("Kenji Fencer")).toBeInTheDocument();
    expect(screen.getByText(/Winner/).textContent).toBe("Winner  Final");
  });

  it("shows dashes for a bout that hasn't started", () => {
    renderCard(bout("upcoming"));

    expect(screen.getAllByText("–")).toHaveLength(2);
  });

  it("doesn't link anywhere", () => {
    renderCard(bout("ended", 15, 11));

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
