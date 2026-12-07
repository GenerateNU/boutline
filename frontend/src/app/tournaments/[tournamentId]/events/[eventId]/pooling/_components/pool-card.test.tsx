import { fireEvent, render, screen } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";

import { PoolCard } from "./pool-card";

const poolingPath = "/tournaments/t/events/e/pooling";
const EVENT = { tournamentId: "t", eventId: "e" };

const pool = buildPool({
  number: 1,
  strip: "Strip 3",
  fencers: [
    ["Yan", "Wang", "New York Fencers Club"],
    ["Caitlin", "Lee", "New York Fencers Club"],
  ],
  bouts: [[1, 2, 5, 2]],
});

function renderCard() {
  render(<PoolCard pool={pool} poolingPath={poolingPath} event={EVENT} />);
}

describe("PoolCard", () => {
  it("switches to standings", () => {
    renderCard();

    fireEvent.click(screen.getByRole("radio", { name: "Standings" }));

    expect(screen.getByRole("columnheader", { name: "Place" })).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "V5" })).not.toBeInTheDocument();
  });

  it("links to the pool page", () => {
    renderCard();

    expect(screen.getByRole("link", { name: "View pool" })).toHaveAttribute("href", `${poolingPath}/pool-1`);
  });
});
