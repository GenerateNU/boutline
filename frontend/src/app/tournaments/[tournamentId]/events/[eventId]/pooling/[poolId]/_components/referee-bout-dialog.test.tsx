import { act, fireEvent, render, screen, within } from "@testing-library/react";

import { buildPool } from "../../_fixtures/build-pool";
import { poolBoutDetail } from "../../_services/pool-bout-detail";

import { RefereeBoutDialog } from "./referee-bout-dialog";

const mockRefresh = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mockRefresh }) }));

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

function reply(status: number, body: unknown) {
  return { ok: status < 400, status, json: async () => body } as unknown as Response;
}

function renderDialog(onOpenChange = jest.fn()) {
  render(<RefereeBoutDialog detail={DETAIL} refereePath={REFEREE_PATH} open onOpenChange={onOpenChange} />);
  return within(screen.getByRole("dialog"));
}

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("RefereeBoutDialog", () => {
  beforeEach(() => mockRefresh.mockReset());

  it.each([
    { option: "Referee with the clock", href: `${REFEREE_PATH}?clock=on` },
    { option: "Referee without the clock", href: `${REFEREE_PATH}?clock=off` },
  ])("$option opens the referee screen in that mode", ({ option, href }) => {
    const dialog = renderDialog();

    expect(dialog.getByRole("link", { name: new RegExp(option) })).toHaveAttribute("href", href);
  });

  it("records a final score: claims the upcoming bout, saves the result, closes and refreshes", async () => {
    const requests: { url: string; body: unknown }[] = [];
    global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      requests.push({ url: String(input), body: init?.body ? JSON.parse(String(init.body)) : null });
      return reply(String(input).endsWith("/result") ? 201 : 200, {});
    }) as typeof fetch;
    const onOpenChange = jest.fn();
    const dialog = renderDialog(onOpenChange);

    fireEvent.click(dialog.getByRole("button", { name: /Enter the final score/ }));
    fireEvent.change(screen.getByRole("textbox", { name: "Yan Wang" }), { target: { value: "5" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Caitlin Lee" }), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Save result" }));
    await settle();

    expect(requests).toEqual([
      { url: "/api/v1/bouts/pool-1-bout-1/claim", body: null },
      { url: "/api/v1/bouts/pool-1-bout-1/result", body: { competitor_1_score: 5, competitor_2_score: 3 } },
    ]);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("shows the server's refusal and stays open", async () => {
    global.fetch = jest.fn(async (input: RequestInfo | URL) =>
      String(input).endsWith("/result") ? reply(400, { detail: "a bout can't end tied" }) : reply(200, {}),
    ) as typeof fetch;
    const onOpenChange = jest.fn();
    const dialog = renderDialog(onOpenChange);

    fireEvent.click(dialog.getByRole("button", { name: /Enter the final score/ }));
    fireEvent.change(screen.getByRole("textbox", { name: "Yan Wang" }), { target: { value: "3" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Caitlin Lee" }), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Save result" }));
    await settle();

    expect(screen.getByRole("alert")).toHaveTextContent("a bout can't end tied");
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("asks for both scores before sending anything", () => {
    global.fetch = jest.fn() as typeof fetch;
    const dialog = renderDialog();

    fireEvent.click(dialog.getByRole("button", { name: /Enter the final score/ }));
    fireEvent.change(screen.getByRole("textbox", { name: "Yan Wang" }), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Save result" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Enter both fencers' scores.");
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("Back returns to the three choices", () => {
    const dialog = renderDialog();

    fireEvent.click(dialog.getByRole("button", { name: /Enter the final score/ }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.getByRole("link", { name: /Referee with the clock/ })).toBeInTheDocument();
  });
});
