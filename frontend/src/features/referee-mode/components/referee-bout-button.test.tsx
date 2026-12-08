import { act, fireEvent, render, screen, within } from "@testing-library/react";

import type { RefereeMode } from "@/types/bout";

import { buildPool } from "@/features/pool/fixtures/build-pool";
import { poolBoutDetail } from "@/features/pool/lib/pool-bout-detail";

import { RefereeBoutButton } from "./referee-bout-button";

const mockPush = jest.fn();
const mockRefresh = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush, refresh: mockRefresh }) }));
jest.mock("../../demo/demo-tools-enabled", () => ({ DEMO_TOOLS_ENABLED: true }));

const POOL = buildPool({
  number: 1,
  fencers: [
    ["Yan", "Wang", "New York Fencers Club"],
    ["Caitlin", "Lee", "Boston Fencing Club"],
  ],
  bouts: [[1, 2, 0, 0, "upcoming"]],
});
const DETAIL = poolBoutDetail(POOL, "pool-1-bout-1")!;
const REFEREE_PATH = "/tournaments/t/events/e/bout/pool-1-bout-1/referee";
const BOUT_URL = "/api/v1/bouts/pool-1-bout-1";

function reply(status: number, body: unknown) {
  return { ok: status < 400, status, json: async () => body } as unknown as Response;
}

// Records every request and answers like the bout routes, holding the saved mode.
function installBackend(mode: RefereeMode | null = null, failures: Record<string, string> = {}) {
  const backend = { mode, requests: [] as { method: string; url: string; body: unknown }[] };
  global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    backend.requests.push({ method, url, body });
    if (failures[url]) {
      return reply(409, { detail: failures[url] });
    }
    if (url === `${BOUT_URL}/referee-mode`) {
      backend.mode = body.referee_mode;
    }
    return reply(200, { id: "pool-1-bout-1", referee_mode: backend.mode });
  }) as typeof fetch;
  return backend;
}

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function openDialog() {
  render(<RefereeBoutButton bout={DETAIL} refereePath={REFEREE_PATH} />);
  fireEvent.click(screen.getByRole("button", { name: "Start Match" }));
  await settle();
}

const option = (title: string) => screen.getByRole("button", { name: new RegExp(title) });

describe("RefereeBoutButton", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockRefresh.mockReset();
  });

  it("asks how to referee a bout with no choice yet", async () => {
    installBackend();
    await openDialog();

    expect(screen.getByRole("dialog", { name: "Referee bout" })).toBeInTheDocument();
  });

  it.each([
    { mode: "timed" as const },
    { mode: "untimed" as const },
  ])("goes straight to the referee screen for a bout already chosen $mode", async ({ mode }) => {
    installBackend(mode);
    await openDialog();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockPush).toHaveBeenCalledWith(REFEREE_PATH);
  });

  it("goes straight to the final score form for a bout already chosen for a result", async () => {
    installBackend("result");
    await openDialog();

    expect(screen.getByRole("dialog", { name: "Final score" })).toBeInTheDocument();
  });

  it.each([
    { title: "Referee with the clock", mode: "timed" },
    { title: "Referee without the clock", mode: "untimed" },
  ])("$title needs a second tap, then saves the choice and opens the screen", async ({ title, mode }) => {
    const backend = installBackend();
    await openDialog();

    fireEvent.click(option(title));
    await settle();
    expect(option(title)).toHaveAccessibleName(/Tap again to confirm/);
    expect(backend.mode).toBeNull();
    expect(mockPush).not.toHaveBeenCalled();

    fireEvent.click(option(title));
    await settle();

    expect(backend.requests.filter((request) => request.method !== "GET")).toEqual([
      { method: "POST", url: `${BOUT_URL}/claim`, body: null },
      { method: "PUT", url: `${BOUT_URL}/referee-mode`, body: { referee_mode: mode } },
    ]);
    expect(mockPush).toHaveBeenCalledWith(REFEREE_PATH);
  });

  it("tapping a different option moves the confirmation to it", async () => {
    const backend = installBackend();
    await openDialog();

    fireEvent.click(option("Referee with the clock"));
    fireEvent.click(option("Referee without the clock"));

    expect(option("Referee with the clock")).not.toHaveAccessibleName(/Tap again/);
    expect(option("Referee with the clock")).toHaveAccessibleName(/Run the bout's time on this screen/);
    expect(option("Referee without the clock")).toHaveAccessibleName(/Tap again to confirm/);
    expect(backend.mode).toBeNull();
  });

  it("shows the refusal when the choice can't be saved", async () => {
    installBackend(null, { [`${BOUT_URL}/referee-mode`]: "how to referee this bout has already been chosen" });
    await openDialog();

    fireEvent.click(option("Referee with the clock"));
    fireEvent.click(option("Referee with the clock"));
    await settle();

    expect(within(screen.getByRole("dialog")).getByRole("alert")).toHaveTextContent(
      "how to referee this bout has already been chosen",
    );
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("confirming Enter the final score saves the choice and records the result", async () => {
    const backend = installBackend();
    await openDialog();

    fireEvent.click(option("Enter the final score"));
    fireEvent.click(option("Enter the final score"));
    await settle();
    expect(backend.mode).toBe("result");

    fireEvent.change(screen.getByRole("textbox", { name: "Yan Wang" }), { target: { value: "5" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Caitlin Lee" }), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Save result" }));
    await settle();

    expect(backend.requests.at(-1)).toEqual({
      method: "POST",
      url: `${BOUT_URL}/result`,
      body: { competitor_1_score: 5, competitor_2_score: 3 },
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("Autofill fills the final score 5 to 3", async () => {
    installBackend("result");
    await openDialog();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Autofill" }));
    });

    expect(screen.getByRole("textbox", { name: "Yan Wang" })).toHaveProperty("value", "5");
    expect(screen.getByRole("textbox", { name: "Caitlin Lee" })).toHaveProperty("value", "3");
  });

  it("shows the server's refusal of a final score and stays open", async () => {
    installBackend("result", { [`${BOUT_URL}/result`]: "a bout can't end tied" });
    await openDialog();

    fireEvent.change(screen.getByRole("textbox", { name: "Yan Wang" }), { target: { value: "3" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Caitlin Lee" }), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Save result" }));
    await settle();

    expect(screen.getByRole("alert")).toHaveTextContent("a bout can't end tied");
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("asks for both scores before sending anything", async () => {
    const backend = installBackend("result");
    await openDialog();

    fireEvent.change(screen.getByRole("textbox", { name: "Yan Wang" }), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Save result" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Enter both fencers' scores.");
    expect(backend.requests.filter((request) => request.url.endsWith("/result"))).toEqual([]);
  });
});
