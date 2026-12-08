import { act, fireEvent, render, screen } from "@testing-library/react";

import { ALICE, BEN, BOUT_ID, EVENT_ID, installBackend } from "../fake-backend";

import { Scoreboard } from "./scoreboard";

const POINTS_TO_WIN = 5;
const STEP_MS = 1300;
const MAX_STEPS = 40;

async function advance(steps: number) {
  for (let step = 0; step < steps; step++) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(STEP_MS);
    });
  }
}

function renderUpcomingBout(options: Parameters<typeof installBackend>[1] = {}) {
  const installed = installBackend([], { status: "upcoming", refereeId: null, refereeMode: "untimed", ...options });
  render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
  return installed;
}

describe("AutoplayControl", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("plays an upcoming bout through to a stored, ended result", async () => {
    const { backend, live } = renderUpcomingBout();
    await screen.findByLabelText("Alice Chen score");

    fireEvent.click(screen.getByRole("button", { name: "Autoplay" }));
    for (let step = 0; step < MAX_STEPS && backend.status !== "ended"; step++) {
      await advance(1);
    }

    const stored = (id: string) =>
      live()
        .filter((score) => score.competitor_id === id)
        .reduce((total, score) => total + score.points, 0);
    expect(backend.status).toBe("ended");
    expect(Math.max(stored(ALICE.id), stored(BEN.id))).toBe(POINTS_TO_WIN);
    expect(Math.min(stored(ALICE.id), stored(BEN.id))).toBeLessThan(POINTS_TO_WIN);
    expect(screen.getByLabelText("Alice Chen score")).toHaveTextContent(String(stored(ALICE.id)));
    expect(screen.getByLabelText("Ben Ortiz score")).toHaveTextContent(String(stored(BEN.id)));
  });

  it("stops where it is when Stop is tapped", async () => {
    const { backend, live } = renderUpcomingBout();
    await screen.findByLabelText("Alice Chen score");

    fireEvent.click(screen.getByRole("button", { name: "Autoplay" }));
    await advance(3);
    fireEvent.click(screen.getByRole("button", { name: "Stop autoplay" }));
    await advance(1);
    const touches = live().length;
    await advance(10);

    expect(touches).toBeGreaterThan(0);
    expect(live()).toHaveLength(touches);
    expect(backend.status).toBe("active");
    expect(screen.getByRole("button", { name: "Autoplay" })).toBeInTheDocument();
  });

  it("keeps a timed bout's clock running between touches", async () => {
    const { backend, live } = renderUpcomingBout({ refereeMode: "timed" });
    await screen.findByLabelText("Alice Chen score");

    fireEvent.click(screen.getByRole("button", { name: "Autoplay" }));
    await advance(6);
    fireEvent.click(screen.getByRole("button", { name: "Stop autoplay" }));
    await advance(1);

    expect(live().length).toBeGreaterThanOrEqual(3);
    expect(backend.clockElapsedMs).toBeGreaterThan(3 * 1000);
  });

  it("keeps touching once a timed bout's clock has run out", async () => {
    const { live } = renderUpcomingBout({ refereeMode: "timed", status: "active", clockElapsedMs: 180_000 });
    await screen.findByLabelText("Alice Chen score");

    fireEvent.click(screen.getByRole("button", { name: "Autoplay" }));
    await advance(3);

    expect(live().length).toBeGreaterThanOrEqual(2);
  });

  it("is not offered for a bout entered as a final score", async () => {
    renderUpcomingBout({ refereeMode: "result" });
    await screen.findByLabelText("Alice Chen score");

    expect(screen.queryByRole("button", { name: "Autoplay" })).not.toBeInTheDocument();
  });
});
