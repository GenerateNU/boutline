import { render, screen } from "@testing-library/react";

import { getTableau } from "../../../../../../../tournaments/[tournamentId]/events/[eventId]/_services/tableau";
import type { Tableau } from "@/app/tournaments/[tournamentId]/events/[eventId]/_types/tableau";
import { getPoolStageResults } from "../../../../../../../tournaments/[tournamentId]/events/[eventId]/pooling/_services/get-pool-stage-results";
import type { PoolStageResultList } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_types/pool-stage-result";
import { Toaster } from "@/components/primitives/toast";
import { getEventDirectElimination } from "../../../../../../../../features/direct-elimination/services/get-event-direct-elimination";
import type { DirectElimination } from "@/types/direct-elimination";

import { DirectEliminationSection } from "./direct-elimination-section";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }));
jest.mock("../../../../../../../tournaments/[tournamentId]/events/[eventId]/_services/tableau", () => ({ getTableau: jest.fn() }));
jest.mock("../../../../../../../tournaments/[tournamentId]/events/[eventId]/pooling/_services/get-pool-stage-results", () => ({
  getPoolStageResults: jest.fn(),
}));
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
  beforeEach(() => {
    jest.mocked(getPoolStageResults).mockResolvedValue({ data: [{ place: 1 }, { place: 2 }] } as PoolStageResultList);
  });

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
      name: "offers an admin the draw form before the tableau is drawn",
      directElimination: DIRECT_ELIMINATION,
      tableau: { rounds: [] },
      canManage: true,
      present: "Generate Tableau",
      absent: ["Start Match", "Waiting for an admin to draw the tableau."],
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
      name: "lists the drawn tableau's bouts instead of the draw form",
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
