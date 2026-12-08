import { act, render, screen } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";
import { LIVE_POLL_INTERVAL_MS } from "@/lib/hooks/use-live-query";

import { LivePool } from "./live-pool";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }));

const seeded = buildPool({
  number: 1,
  fencers: [
    ["Yan", "Wang", "NY"],
    ["Caitlin", "Lee", "NY"],
  ],
});
const polled = buildPool({
  number: 1,
  fencers: [
    ["Yan", "Wang", "NY"],
    ["Caitlin", "Lee", "NY"],
    ["Claire", "Min", "BOS"],
  ],
});

describe("LivePool", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    global.fetch = fetchMock;
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ ...polled, id: seeded.id }) });
  });

  afterEach(() => {
    fetchMock.mockReset();
    jest.useRealTimers();
  });

  function renderLive() {
    render(
      <LivePool
        initialPool={seeded}
        poolingPath="/p"
        fencersPath="/f"
        event={{ tournamentId: "t", eventId: "e" }}
        eventName="Epee"
      />,
    );
  }

  it("renders the seeded pool and the updated caption without fetching", () => {
    renderLive();

    expect(screen.getByText("2 Fencers")).toBeInTheDocument();
    expect(screen.getByText("Updated just now")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("replaces the pool in place when a poll returns", async () => {
    renderLive();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(LIVE_POLL_INTERVAL_MS);
    });

    expect(fetchMock.mock.calls[0][0]).toBe(`/api/v1/pool-sheets/${seeded.id}`);
    expect(screen.getByText("3 Fencers")).toBeInTheDocument();
  });

  it("flags a failed poll while keeping the pool", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });
    renderLive();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(LIVE_POLL_INTERVAL_MS);
    });

    expect(screen.getByText("2 Fencers")).toBeInTheDocument();
    expect(screen.getByText(/Couldn't refresh/)).toBeInTheDocument();
  });
});
