import { render, screen } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";

import { PoolStandingsTable } from "./pool-standings-table";

// Listed in pool order; the table orders them by place.
const pool = buildPool({
  number: 1,
  fencers: [
    ["Zoe", "Kim", "Cambridge FC", { place: 3, touches_scored: 6, touches_received: 9, indicator: -3 }],
    ["Ava", "Johnson", "MIT Fencing", { place: 1, touches_scored: 10, touches_received: 6, indicator: 4 }],
    ["Noah", "Park", "Boston Fencing Club", { place: 2, touches_scored: 8, touches_received: 7, indicator: 1 }],
  ],
});

describe("PoolStandingsTable", () => {
  it("lists fencers in standing order as row headers", () => {
    render(<PoolStandingsTable pool={pool} />);

    const names = screen
      .getAllByRole("rowheader")
      .map((header) => header.querySelector("span")?.textContent);

    expect(names).toEqual(["Johnson, Ava", "Park, Noah", "Kim, Zoe"]);
  });
});
