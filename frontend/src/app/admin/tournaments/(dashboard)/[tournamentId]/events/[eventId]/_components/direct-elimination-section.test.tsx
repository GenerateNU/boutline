import { render, screen } from "@testing-library/react";

import { getTableau } from "@/features/tableau/services/get-tableau";
import type { Tableau } from "@/features/tableau/types/tableau";
import { Toaster } from "@/components/primitives/toast";
import { getEventDirectElimination } from "../../../../../../../../features/direct-elimination/services/get-event-direct-elimination";
import type { DirectElimination } from "@/features/direct-elimination/types/direct-elimination";

import { DirectEliminationSection } from "./direct-elimination-section";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }));
jest.mock("../../../../../../../../features/tableau/services/get-tableau", () => ({ getTableau: jest.fn() }));
jest.mock("../../../../../../../../features/direct-elimination/services/get-event-direct-elimination", () => ({
  getEventDirectElimination: jest.fn(),
}));

const DIRECT_ELIMINATION: DirectElimination = {
  id: "de-1",
  status: "upcoming",
  event_id: "e1",
  started_at: null,
  completed_at: null,
  created_at: "2026-10-06T12:00:00Z",
  updated_at: "2026-10-06T12:00:00Z",
};

const DRAWN: Tableau = {
  rounds: [
    {
      id: "8",
      size: 8,
      name: "Table of 8",
      boutName: "Table of 8",
      bouts: [
        {
          id: "b-1",
          number: 1,
          status: "upcoming",
          top: { id: "f-1", firstName: "Top", lastName: "Name", club: "", seed: 1 },
          bottom: { id: "f-8", firstName: "Bottom", lastName: "Name", club: "", seed: 8 },
        },
      ],
    },
  ],
};

async function renderSection(canManage: boolean) {
  render(<Toaster>{await DirectEliminationSection({ tournamentId: "t1", eventId: "e1", canManage })}</Toaster>);
}

describe("DirectEliminationSection", () => {

  it.each([
    {
      name: "offers an admin Create when there is no DE, even if the tableau can't load",
      directElimination: null,
      tableau: null,
      canManage: true,
      present: "Create direct elimination",
      absent: ["Generate Tableau", "Start Match"],
    },
    {
      name: "tells a referee there is no DE yet",
      directElimination: null,
      tableau: null,
      canManage: false,
      present: "No direct elimination yet.",
      absent: ["Create direct elimination"],
    },
    {
      name: "leaves the draw to Advance to DE above the pools before the tableau is drawn",
      directElimination: DIRECT_ELIMINATION,
      tableau: { rounds: [] },
      canManage: true,
      present: "Not Started",
      absent: ["Generate Tableau", "Start Match", "Waiting for an admin to draw the tableau."],
    },
    {
      name: "tells a referee to wait before the tableau is drawn",
      directElimination: DIRECT_ELIMINATION,
      tableau: { rounds: [] },
      canManage: false,
      present: "Waiting for an admin to draw the tableau.",
      absent: ["Generate Tableau"],
    },
    {
      name: "lists the drawn tableau's bouts to an admin",
      directElimination: DIRECT_ELIMINATION,
      tableau: DRAWN,
      canManage: true,
      present: "Start Match",
      absent: ["Generate Tableau", "Waiting for an admin to draw the tableau."],
    },
    {
      name: "lists the drawn tableau's bouts to a referee",
      directElimination: DIRECT_ELIMINATION,
      tableau: DRAWN,
      canManage: false,
      present: "Start Match",
      absent: ["Waiting for an admin to draw the tableau."],
    },
  ])("$name", async ({ directElimination, tableau, canManage, present, absent }) => {
    jest.mocked(getEventDirectElimination).mockResolvedValue(directElimination);
    if (tableau) {
      jest.mocked(getTableau).mockResolvedValue(tableau);
    } else {
      jest.mocked(getTableau).mockRejectedValue(new Error("tableau failed"));
    }

    await renderSection(canManage);

    expect(screen.getByText(present)).toBeInTheDocument();
    absent.forEach((text) => expect(screen.queryByText(text)).not.toBeInTheDocument());
  });
});
