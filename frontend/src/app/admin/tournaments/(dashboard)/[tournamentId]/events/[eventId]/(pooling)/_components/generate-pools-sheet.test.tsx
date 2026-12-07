import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { apiRequest } from "@/services/api-request";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";

import { ProposedPool } from "../_types/proposed-pool";
import { GeneratePoolsSheet } from "./generate-pools-sheet";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const PROPOSAL: ProposedPool[] = [
  {
    number: 1,
    fencers: [
      { competitor_id: "c1", first_name: "Ann", last_name: "Lee", rating: "A", rating_year: 26, team: "Boston FC" },
      { competitor_id: "c2", first_name: "Bob", last_name: "Ray", rating: "B", rating_year: 5, team: "" },
      { competitor_id: "c3", first_name: "Cy", last_name: "Poe", rating: "C", rating_year: 24, team: "Salle X" },
    ],
  },
  {
    number: 2,
    fencers: [
      { competitor_id: "c4", first_name: "Di", last_name: "Fox", rating: "D", rating_year: 23, team: "Salle Y" },
      { competitor_id: "c5", first_name: "Ed", last_name: "Kim", rating: "U", rating_year: null, team: "Salle Z" },
    ],
  },
];

function mockApi(overrides: Record<string, () => Promise<unknown>> = {}) {
  jest.mocked(apiRequest).mockImplementation(async (path) => {
    const key = Object.keys(overrides).find((suffix) => path.endsWith(suffix));
    if (key) {
      return overrides[key]();
    }
    if (path.endsWith("/proposed-pools")) {
      return { pools: PROPOSAL };
    }
    return path === "/pool-stages" ? { id: "new-stage" } : {};
  });
}

function renderSheet(poolStageId: string | null = "s1", checkedInCount = 5) {
  render(
    <Toaster>
      <GeneratePoolsSheet
        eventId="e1"
        poolStageId={poolStageId}
        checkedInCount={checkedInCount}
        fencerCount={12}
      />
    </Toaster>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Generate Pools" }));
}

function requestsTo(path: string) {
  return jest.mocked(apiRequest).mock.calls.filter(([called]) => called === path);
}

describe("GeneratePoolsSheet", () => {
  beforeEach(() => {
    refresh.mockClear();
    jest.mocked(apiRequest).mockReset();
    mockApi();
  });

  it("renders the proposal grouped by pool in seed order", async () => {
    renderSheet();

    const pool1 = within(await screen.findByRole("list", { name: "Pool 1 fencers" })).getAllByRole("listitem");
    expect(pool1.map((item) => item.textContent)).toEqual(["Ann LeeBoston FCA26", "Bob RayNo clubB05", "Cy PoeSalle XC24"]);
    expect(within(screen.getByRole("list", { name: "Pool 2 fencers" })).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("5/12 fencers checked in")).toBeVisible();
    expect(screen.getByRole("button", { name: "Create 2 pools" })).toBeEnabled();
  });

  it("creates the proposed pools, toasts and refreshes", async () => {
    renderSheet();
    fireEvent.click(await screen.findByRole("button", { name: "Create 2 pools" }));

    expect(await screen.findByText("2 pools created")).toBeInTheDocument();
    expect(requestsTo("/pools")[0][1]).toEqual({
      method: "POST",
      body: JSON.stringify({
        pools: [
          { pool_stage_id: "s1", number: 1, fencers: ["c1", "c2", "c3"] },
          { pool_stage_id: "s1", number: 2, fencers: ["c4", "c5"] },
        ],
      }),
    });
    expect(refresh).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("shows a proposal error inline and disables Create", async () => {
    const message = "3 competitors cannot be split into pools of 4 to 10 fencers";
    mockApi({ "/proposed-pools": () => Promise.reject(new Error(message)) });
    renderSheet();

    const dialog = await screen.findByRole("dialog", { name: "Generate Pools" });
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(message);
    expect(within(dialog).getByRole("button", { name: "Create 0 pools" })).toBeDisabled();
  });

  it.each([
    [0, "0/12 fencers checked in. Check in at least 4 on the Fencers tab to generate pools."],
    [3, "3/12 fencers checked in. Check in at least 4 on the Fencers tab to generate pools."],
  ])("asks for check-ins instead of proposing with %i checked in", async (checkedInCount, countText) => {
    renderSheet(null, checkedInCount);

    const dialog = await screen.findByRole("dialog", { name: "Generate Pools" });
    expect(within(dialog).getByText(countText)).toBeVisible();
    expect(within(dialog).getByRole("button", { name: "Create 0 pools" })).toBeDisabled();
    expect(apiRequest).not.toHaveBeenCalled();
  });

  it("offers Retry after the create times out", async () => {
    mockApi({ "/pools": () => Promise.reject(new RequestTimeoutError()) });
    renderSheet();
    fireEvent.click(await screen.findByRole("button", { name: "Create 2 pools" }));

    expect(await screen.findByText(REQUEST_TIMEOUT_MESSAGE)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled());

    mockApi();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("2 pools created")).toBeInTheDocument();
    expect(requestsTo("/pools")).toHaveLength(2);
  });

  it("creates the pool stage first when the event has none", async () => {
    renderSheet(null);
    fireEvent.click(await screen.findByRole("button", { name: "Create 2 pools" }));

    expect(await screen.findByText("2 pools created")).toBeInTheDocument();
    expect(requestsTo("/pool-stages")).toHaveLength(1);
    expect(requestsTo("/pool-stages/new-stage/proposed-pools")).toHaveLength(1);
    expect(JSON.parse(requestsTo("/pools")[0][1]?.body as string).pools[0].pool_stage_id).toBe("new-stage");
  });

  it("creates one pool stage when reopened before the first creation returns", async () => {
    let finish!: () => void;
    mockApi({ "/pool-stages": () => new Promise((resolve) => (finish = () => resolve({ id: "new-stage" }))) });
    renderSheet(null);
    await screen.findByRole("dialog", { name: "Generate Pools" });

    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Generate Pools" }));
    await act(async () => finish());

    expect(await screen.findByRole("button", { name: "Create 2 pools" })).toBeEnabled();
    expect(requestsTo("/pool-stages")).toHaveLength(1);
  });

  it("can't be closed while the create is in flight", async () => {
    let finish!: () => void;
    mockApi({ "/pools": () => new Promise((resolve) => (finish = () => resolve({}))) });
    renderSheet();
    fireEvent.click(await screen.findByRole("button", { name: "Create 2 pools" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Create 2 pools" })).toBeDisabled());

    fireEvent.keyDown(document.activeElement!, { key: "Escape" });

    expect(screen.getByRole("dialog", { name: "Generate Pools" })).toBeInTheDocument();
    await act(async () => finish());
  });
});
