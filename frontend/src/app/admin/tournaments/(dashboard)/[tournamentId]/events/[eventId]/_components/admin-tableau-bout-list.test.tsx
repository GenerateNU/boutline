import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import type { TableauBout, TableauRound } from "@/app/tournaments/[tournamentId]/events/[eventId]/_types/tableau";

import { AdminTableauBoutList } from "./admin-tableau-bout-list";

const push = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: jest.fn() }) }));

const BASE_PATH = "/tournaments/t/events/e/bout";

function bout(status: TableauBout["status"], scores?: [number, number], id = "b-1", number = 1): TableauBout {
  return {
    id,
    number,
    status,
    top: { id: `${id}-top`, firstName: "Top", lastName: "Name", club: "", seed: 1 },
    bottom: { id: `${id}-bottom`, firstName: "Bottom", lastName: "Name", club: "", seed: 8 },
    topScore: scores?.[0],
    bottomScore: scores?.[1],
    winnerId: status === "ended" ? `${id}-top` : undefined,
  };
}

function round(size: number, name: string, bouts: TableauBout[]): TableauRound {
  return { id: String(size), size, name, boutName: name, bouts };
}

// jsdom has no fetch to spy on, so the double is assigned and removed after each test.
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
  beforeEach(() => {
    push.mockClear();
  });

  afterEach(() => {
    Reflect.deleteProperty(global, "fetch");
  });

  it.each([
    {
      name: "hides a round with no bouts",
      rounds: [round(8, "Table of 8", [bout("upcoming")]), round(4, "Semi-finals", [])],
      button: "Start Match",
      text: /Table of 8/,
      absent: ["Semi-finals"],
    },
    {
      name: "offers Start Match on an upcoming bout",
      rounds: [round(8, "Table of 8", [bout("upcoming")])],
      button: "Start Match",
      text: /Top Name\s*–.*Bottom Name\s*–/,
      absent: ["Continue Match"],
    },
    {
      name: "offers Continue Match on an active bout and shows each fencer's score",
      rounds: [round(8, "Table of 8", [bout("active", [3, 2])])],
      button: "Continue Match",
      text: /Top Name\s*3.*Bottom Name\s*2/,
      absent: ["Start Match"],
    },
    {
      name: "shows an ended bout's score with no referee button",
      rounds: [round(8, "Table of 8", [bout("ended", [15, 9])])],
      button: null,
      text: /Top Name\s*15.*Bottom Name\s*9/,
      absent: ["Start Match", "Continue Match"],
    },
  ])("$name", ({ rounds, button, text, absent }) => {
    renderList(rounds);

    const group = screen.getByRole("group", { name: "Table of 8 1" });
    expect(group).toHaveTextContent(text);
    expect(within(group).queryAllByRole("button").map((b) => b.textContent)).toEqual(button ? [button] : []);
    absent.forEach((label) => expect(screen.queryByText(label)).not.toBeInTheDocument());
  });

  it("names each bout's group so its referee button can be told apart", () => {
    renderList([round(8, "Table of 8", [bout("upcoming", undefined, "b-1", 1), bout("upcoming", undefined, "b-2", 2)])]);

    for (const name of ["Table of 8 1", "Table of 8 2"]) {
      expect(within(screen.getByRole("group", { name })).getByRole("button", { name: "Start Match" })).toBeInTheDocument();
    }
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
