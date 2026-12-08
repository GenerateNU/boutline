import { fireEvent, render, screen } from "@testing-library/react";

import { Button } from "@/components/primitives/button";
import { fetchScoreHistory } from "@/features/scoring/services/fetch-score-history";

import { TableauBout } from "../../_types/tableau";
import { BoutCard } from "./bout-card";

jest.mock("../../../../../../../features/scoring/services/fetch-score-history");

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

function renderCard(testBout: TableauBout, nextLabel?: string, pin?: React.ReactNode) {
  render(
    <BoutCard
      bout={testBout}
      title="Bout 1"
      roundName="Table of 16"
      nextLabel={nextLabel}
      pin={pin}
    />,
  );
}

describe("BoutCard", () => {
  beforeEach(() => {
    jest.mocked(fetchScoreHistory).mockResolvedValue([]);
  });

  it("opens the bout detail when pressed, but not when its pin slot is", async () => {
    const onPin = jest.fn();
    renderCard(bout("ended", 15, 11), undefined, <Button onClick={onPin}>Pin it</Button>);

    fireEvent.click(screen.getByRole("button", { name: "Pin it" }));
    expect(onPin).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Score history, Maya Fencer vs Kenji Fencer" }),
    );
    expect(await screen.findByRole("dialog")).toHaveTextContent("Table of 16, bout 1");
  });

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
