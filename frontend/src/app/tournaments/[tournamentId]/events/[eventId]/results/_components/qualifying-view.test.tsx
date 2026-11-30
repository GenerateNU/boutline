import { render, screen, within } from "@testing-library/react";

import type { QualifyingFencer, ResultStatus } from "../_types/qualifying-results";
import { QualifyingView } from "./qualifying-view";

function fencer(id: string, lastName: string, place: number, status: ResultStatus): QualifyingFencer {
  return {
    id,
    firstName: "Fen",
    lastName,
    club: "Boston Blade",
    rating: "A26",
    place,
    pool: 1,
    strip: "3",
    status,
  };
}

function renderView(fencers: QualifyingFencer[]) {
  render(<QualifyingView fencers={fencers} eventName="Senior Epee" eventStatus="active" />);
}

const section = (name: string) => within(screen.getByRole("heading", { name }).closest("section")!);

describe("QualifyingView", () => {
  it("lists standings in place order before the tableau is drawn", () => {
    renderView([fencer("1", "Adams", 1, "pending"), fencer("2", "Baker", 2, "pending")]);

    expect(screen.getByRole("heading", { name: "Standings" })).toBeInTheDocument();
    expect(screen.getByText("Qualifiers are set once the tableau is drawn.")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      expect.stringContaining("Adams"),
      expect.stringContaining("Baker"),
    ]);
    expect(screen.queryByText("fencers qualified")).not.toBeInTheDocument();
  });

  it("splits qualifiers from disqualifiers once drawn", () => {
    renderView([
      fencer("1", "Adams", 1, "advanced"),
      fencer("2", "Baker", 2, "advanced"),
      fencer("3", "Clark", 3, "eliminated"),
    ]);

    expect(screen.getByText("2 Qualifiers")).toBeInTheDocument();
    expect(screen.getByText("1 Disqualifiers")).toBeInTheDocument();
    expect(screen.getByText("67%")).toBeInTheDocument();
    expect(section("Qualifiers").getByText(/Adams/)).toBeInTheDocument();
    expect(section("Qualifiers").getByText(/Baker/)).toBeInTheDocument();
    expect(section("Qualifiers").queryByText(/Clark/)).not.toBeInTheDocument();
    expect(section("Disqualifiers").getByText(/Clark/)).toBeInTheDocument();
  });

  it("leaves out the qualifiers section when every fencer was eliminated", () => {
    renderView([fencer("1", "Adams", 1, "eliminated")]);

    expect(screen.getByText("0 Qualifiers")).toBeInTheDocument();
    expect(screen.getByText("0%")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Qualifiers" })).not.toBeInTheDocument();
    expect(section("Disqualifiers").getByText(/Adams/)).toBeInTheDocument();
  });

  it("leaves out the disqualifiers section when every fencer advanced", () => {
    renderView([fencer("1", "Adams", 1, "advanced")]);

    expect(screen.getByText("1 Qualifiers")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Disqualifiers" })).not.toBeInTheDocument();
    expect(section("Qualifiers").getByText(/Adams/)).toBeInTheDocument();
  });
});
