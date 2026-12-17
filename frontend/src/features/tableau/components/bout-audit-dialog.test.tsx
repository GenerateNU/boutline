import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { fetchScoreHistory } from "@/features/scoring/services/fetch-score-history";
import { ScoringHistoryEntry } from "@/features/scoring/types/scoring";

import { TableauBout } from "@/features/tableau/types/tableau";
import { BoutAuditDialog } from "./bout-audit-dialog";

jest.mock("../../scoring/services/fetch-score-history");

const fetchMock = jest.mocked(fetchScoreHistory);

const fencer = (id: string, firstName: string, club: string) => ({
  id,
  firstName,
  lastName: "Fencer",
  club,
  seed: 1,
});

const bout = (overrides: Partial<TableauBout> = {}): TableauBout => ({
  id: "b-1",
  number: 3,
  status: "ended",
  location: "Strip 4",
  top: fencer("t", "Maya", "Alpha FC"),
  bottom: fencer("b", "Kenji", "Beta FC"),
  topScore: 15,
  bottomScore: 11,
  winnerId: "t",
  ...overrides,
});

const entry: ScoringHistoryEntry = {
  id: 1,
  kind: "touch",
  competitor_id: "t",
  carded_competitor_id: null,
  points: 1,
  created_at: "2026-01-01T10:00:00Z",
  revoked_at: null,
  competitor_1_score: 1,
  competitor_2_score: 0,
};

function renderDialog(testBout: TableauBout) {
  render(
    <div className="relative">
      <BoutAuditDialog bout={testBout} roundName="Table of 16" />
    </div>,
  );
}

describe("BoutAuditDialog", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue([entry]);
  });

  it("opens the bout detail with the score history", async () => {
    renderDialog(bout());

    fireEvent.click(screen.getByRole("button", { name: "Score history, Maya Fencer vs Kenji Fencer" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Table of 16, bout 3");
    expect(dialog).toHaveTextContent("Maya Fencer");
    expect(dialog).toHaveTextContent("Alpha FC");
    expect(dialog).toHaveTextContent("Kenji Fencer");
    expect(dialog).toHaveTextContent("Final");
    expect(dialog).toHaveTextContent("Strip 4");
    expect(dialog).toHaveTextContent("V");
    expect(dialog).toHaveTextContent("D");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("b-1", expect.any(AbortSignal)));
    expect(await screen.findByText("1 - 0")).toBeInTheDocument();
  });

  it("shows a dash for a missing strip", async () => {
    renderDialog(bout({ location: undefined }));

    fireEvent.click(screen.getByRole("button", { name: /score history/i }));

    expect(await screen.findByRole("dialog")).toHaveTextContent("–Strip");
  });

  it("shows nothing recorded without a request for an upcoming bout", async () => {
    renderDialog(bout({ status: "upcoming", topScore: undefined, bottomScore: undefined, winnerId: undefined }));

    fireEvent.click(screen.getByRole("button", { name: /score history/i }));

    expect(await screen.findByText("Nothing recorded yet.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
