import { render, screen } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";

import { PoolHeader } from "./pool-header";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ back: jest.fn() }),
}));

const POOL = buildPool({ number: 1, strip: "Strip 3", fencers: [] });

describe("PoolHeader", () => {
  it("shows the event name above the pool details", () => {
    render(
      <PoolHeader
        pool={POOL}
        poolingPath="/tournaments/t/events/e/pooling"
        event={{ tournamentId: "t", eventId: "e" }}
        eventName="Men's Epee"
      />,
    );

    expect(screen.getByText("Men's Epee")).toBeVisible();
  });
});
