import { render, screen } from "@testing-library/react";

import type { PoolBoard, PoolBout, PoolFencer } from "@/features/pool/types/pool-board";
import { apiRequest } from "@/services/api-request";
import type { ScoringHistoryEntry } from "@/features/scoring/types/scoring";

import { BoutAuditLogDialog } from "./bout-audit-log-dialog";

jest.mock("../../../../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

function fencer(id: string, first: string, last: string): PoolFencer {
  return { competitor_id: id, first_name: first, last_name: last } as PoolFencer;
}

const POOL = { fencers: [fencer("a", "Ada", "Quinn"), fencer("b", "Bo", "Rivera")] } as PoolBoard;
const BOUT = { id: "b1" } as PoolBout;

function entry(id: number, competitorId: string, scores: [number, number], revoked: boolean): ScoringHistoryEntry {
  return {
    id,
    kind: "touch",
    competitor_id: competitorId,
    carded_competitor_id: null,
    points: 1,
    created_at: "2026-01-01T10:00:00Z",
    revoked_at: revoked ? "2026-01-01T10:01:00Z" : null,
    competitor_1_score: scores[0],
    competitor_2_score: scores[1],
  };
}

function renderDialog() {
  render(<BoutAuditLogDialog bout={BOUT} pool={POOL} onOpenChange={jest.fn()} />);
}

describe("BoutAuditLogDialog", () => {
  beforeEach(() => apiRequestMock.mockReset());

  it("lists each touch with the running score and marks revoked ones", async () => {
    apiRequestMock.mockResolvedValue({
      data: [entry(1, "a", [1, 0], false), entry(2, "b", [1, 1], true)],
    });
    renderDialog();

    expect(await screen.findByText("Touch ADA QUINN")).toBeInTheDocument();
    expect(screen.getByText("Touch BO RIVERA")).toBeInTheDocument();
    expect(screen.getByText("1 - 0")).toBeInTheDocument();
    expect(screen.getByText("1 - 1")).toBeInTheDocument();
    expect(screen.getAllByText("Revoked")).toHaveLength(1);
    expect(apiRequestMock).toHaveBeenCalledWith("/scoring/match/b1/history", { signal: undefined });
  });

  it("labels a double touch without a scorer", async () => {
    apiRequestMock.mockResolvedValue({ data: [{ ...entry(1, "a", [1, 1], false), kind: "double" }] });
    renderDialog();

    expect(await screen.findByText("Double touch")).toBeInTheDocument();
    expect(screen.queryByText(/ADA QUINN/)).not.toBeInTheDocument();
  });

  it("names the carded fencer on a red card, not the opponent who gets the point", async () => {
    apiRequestMock.mockResolvedValue({
      data: [{ ...entry(1, "b", [0, 1], false), kind: "red", carded_competitor_id: "a" }],
    });
    renderDialog();

    expect(await screen.findByText("Red card ADA QUINN")).toBeInTheDocument();
  });

  it("shows the overtime entry in order among the touches with the tied score", async () => {
    apiRequestMock.mockResolvedValue({
      data: [
        entry(3, "a", [2, 1], false),
        { ...entry(0, "b", [1, 1], false), kind: "overtime", points: 0 },
        entry(1, "a", [1, 0], false),
      ],
    });
    renderDialog();

    expect(await screen.findByText("Overtime, advantage BO RIVERA")).toBeInTheDocument();
    const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
    expect(rows[0]).toContain("Touch ADA QUINN");
    expect(rows[1]).toContain("Overtime, advantage BO RIVERA");
    expect(rows[1]).toContain("1 - 1");
    expect(rows[2]).toContain("1 - 0");
  });

  it("says so when no touches were recorded", async () => {
    apiRequestMock.mockResolvedValue({ data: [] });
    renderDialog();

    expect(await screen.findByText("No touches recorded.")).toBeInTheDocument();
  });

  it("shows an alert when the history fails to load", async () => {
    apiRequestMock.mockRejectedValue(new Error("history unavailable"));
    renderDialog();

    expect(await screen.findByRole("alert")).toHaveTextContent("history unavailable");
  });
});
