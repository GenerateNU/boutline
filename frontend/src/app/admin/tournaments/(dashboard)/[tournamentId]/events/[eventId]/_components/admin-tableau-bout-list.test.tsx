import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { TableauBout, TableauRound } from "@/app/tournaments/[tournamentId]/events/[eventId]/_types/tableau";

import { AdminTableauBoutList } from "./admin-tableau-bout-list";

const push = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: jest.fn() }) }));

const BASE_PATH = "/tournaments/t/events/e/bout";

function bout(status: TableauBout["status"], scores?: [number, number]): TableauBout {
  return {
    id: "b-1",
    number: 1,
    status,
    top: { id: "t-1", firstName: "Top", lastName: "Name", club: "", seed: 1 },
    bottom: { id: "u-1", firstName: "Bottom", lastName: "Name", club: "", seed: 8 },
    topScore: scores?.[0],
    bottomScore: scores?.[1],
    winnerId: status === "ended" ? "t-1" : undefined,
  };
}

function round(size: number, name: string, bouts: TableauBout[]): TableauRound {
  return { id: String(size), size, name, boutName: name, bouts };
}

function mockBoutMode(refereeMode: string | null) {
  global.fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ id: "b-1", referee_mode: refereeMode }),
  })) as unknown as typeof fetch;
}

function renderList(rounds: TableauRound[]) {
  render(<AdminTableauBoutList rounds={rounds} refereeBasePath={BASE_PATH} />);
}

describe("AdminTableauBoutList", () => {
  it.each([
    {
      name: "hides a round with no bouts",
      rounds: [round(8, "Table of 8", [bout("upcoming")]), round(4, "Semi-finals", [])],
      present: ["Table of 8"],
      absent: ["Semi-finals"],
    },
    {
      name: "offers Start Match on an upcoming bout",
      rounds: [round(8, "Table of 8", [bout("upcoming")])],
      present: ["Start Match"],
      absent: ["Continue Match"],
    },
    {
      name: "offers Continue Match on an active bout and shows its score",
      rounds: [round(8, "Table of 8", [bout("active", [3, 2])])],
      present: ["Continue Match", "3", "2"],
      absent: ["Start Match"],
    },
    {
      name: "shows an ended bout's score with no referee button",
      rounds: [round(8, "Table of 8", [bout("ended", [15, 9])])],
      present: ["15", "9"],
      absent: ["Start Match", "Continue Match"],
    },
  ])("$name", ({ rounds, present, absent }) => {
    renderList(rounds);

    present.forEach((text) => expect(screen.getAllByText(text).length).toBeGreaterThan(0));
    absent.forEach((text) => expect(screen.queryByText(text)).not.toBeInTheDocument());
  });

  it("opens the referee dialog for the bout's fencers", async () => {
    mockBoutMode(null);
    renderList([round(8, "Table of 8", [bout("upcoming")])]);

    fireEvent.click(screen.getByRole("button", { name: "Start Match" }));

    await waitFor(() => expect(screen.getByText("Top Name vs Bottom Name")).toBeInTheDocument());
  });

  it("goes straight to the bout's referee screen once its mode is chosen", async () => {
    mockBoutMode("timed");
    renderList([round(8, "Table of 8", [bout("active", [3, 2])])]);

    fireEvent.click(screen.getByRole("button", { name: "Continue Match" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith(`${BASE_PATH}/b-1/referee`));
  });
});
