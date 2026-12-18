import { act, render, screen } from "@testing-library/react";

import { LIVE_POLL_INTERVAL_MS } from "@/hooks/use-live-query";
import { BoutStatus } from "@/features/bout/types/bout";
import { ScoringHistoryEntry } from "@/features/scoring/types/scoring";

import { fetchScoreHistory } from "../services/fetch-score-history";

import { LiveScoreHistory } from "./live-score-history";

jest.mock("../services/fetch-score-history");

const fetchMock = jest.mocked(fetchScoreHistory);
const nameOf = (id: string) => (id === "a" ? "ANN" : "BEN");

function entry(id: number, revokedAt: string | null = null): ScoringHistoryEntry {
  return {
    id,
    kind: "touch",
    competitor_id: "a",
    carded_competitor_id: null,
    points: 1,
    created_at: "2026-01-01T10:00:00Z",
    revoked_at: revokedAt,
    competitor_1_score: id,
    competitor_2_score: 0,
  };
}

async function tick(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

function renderHistory(status: BoutStatus) {
  return render(<LiveScoreHistory boutId="bout" status={status} nameOf={nameOf} />);
}

describe("LiveScoreHistory", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    fetchMock.mockReset();
    fetchMock.mockResolvedValue([entry(1)]);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    { status: "upcoming" as const, requests: 0, text: "Nothing recorded yet.", updated: false },
    { status: "active" as const, requests: 2, text: "1 - 0", updated: true },
    { status: "ended" as const, requests: 1, text: "1 - 0", updated: false },
  ])("$status: $requests requests over two intervals", async ({ status, requests, text, updated }) => {
    renderHistory(status);
    await tick(LIVE_POLL_INTERVAL_MS * 2 - 1);

    expect(fetchMock).toHaveBeenCalledTimes(requests);
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByText(/^Updated/) !== null).toBe(updated);
  });

  it("loads once more when the bout ends, then stops", async () => {
    const { rerender } = renderHistory("active");
    await tick(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    rerender(<LiveScoreHistory boutId="bout" status="ended" nameOf={nameOf} />);
    await tick(LIVE_POLL_INTERVAL_MS * 3);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(/^Updated/)).not.toBeInTheDocument();
  });

  it("keeps the rows when a poll fails", async () => {
    fetchMock.mockResolvedValueOnce([entry(1)]).mockRejectedValueOnce(new Error("boom"));
    renderHistory("active");
    await tick(0);
    await tick(LIVE_POLL_INTERVAL_MS);

    expect(screen.getByText("1 - 0")).toBeInTheDocument();
    expect(screen.getByText(/Couldn.t refresh/)).toBeInTheDocument();
  });

  it("shows revoked touches as revoked", async () => {
    fetchMock.mockResolvedValue([entry(1), entry(2, "2026-01-01T10:01:00Z")]);
    renderHistory("ended");
    await tick(0);

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getAllByText("Revoked")).toHaveLength(1);
  });

  it("shows an error with Try again when the first load fails", async () => {
    fetchMock.mockRejectedValueOnce(new Error("boom"));
    renderHistory("ended");
    await tick(0);

    expect(screen.getByRole("alert")).toHaveTextContent("boom");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
