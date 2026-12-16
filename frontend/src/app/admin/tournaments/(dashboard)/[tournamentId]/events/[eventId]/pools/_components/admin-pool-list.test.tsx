import { fireEvent, render, screen } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import type { PoolBoard, PoolStatus } from "@/features/pool/types/pool-board";
import { apiRequest } from "@/services/api-request";

import { AdminPoolList } from "./admin-pool-list";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);
const POOLS_PATH = "/admin/tournaments/t1/events/e1/pools";

function pool(status: PoolStatus): PoolBoard {
  return {
    id: "p1",
    pool_stage_id: "s1",
    number: 1,
    strip: "Strip 3",
    status,
    start_time: null,
    started_at: null,
    completed_at: null,
    fencers: [],
    bouts: [],
  };
}

function renderList(status: PoolStatus, editing: boolean, canProgress = false) {
  render(
    <Toaster>
      <AdminPoolList
        pools={[pool(status)]}
        editing={editing}
        canProgress={canProgress}
        poolsPath={POOLS_PATH}
        tournamentId="t1"
        eventId="e1"
        maxFencers={10}
      />
    </Toaster>,
  );
}

describe("AdminPoolList", () => {
  beforeEach(() => {
    refresh.mockClear();
    apiRequestMock.mockReset();
  });

  const cases = [
    { editing: false, status: "upcoming", view: true, edit: false, del: false },
    { editing: false, status: "active", view: true, edit: false, del: false },
    { editing: true, status: "upcoming", view: false, edit: true, del: true },
    { editing: true, status: "active", view: false, edit: true, del: false },
    { editing: true, status: "ended", view: false, edit: true, del: false },
  ] as const;

  it.each(cases)("editing=$editing status=$status", ({ editing, status, view, edit, del }) => {
    renderList(status, editing);

    const viewLink = screen.queryByRole("link", { name: "View Pool" });
    expect(Boolean(viewLink)).toBe(view);
    if (viewLink) {
      expect(viewLink).toHaveAttribute("href", `${POOLS_PATH}/p1`);
    }
    expect(Boolean(screen.queryByRole("button", { name: "Edit Pool" }))).toBe(edit);
    // In edit mode the trash replaces the status badge, usable only before the pool starts.
    const deleteButton = screen.queryByRole("button", { name: "Delete pool" });
    expect(Boolean(deleteButton)).toBe(editing);
    expect(screen.queryByText(/upcoming|in progress|completed/i) === null).toBe(editing);
    if (deleteButton) {
      expect(deleteButton.hasAttribute("disabled")).toBe(!del);
    }
  });

  it.each([
    { canProgress: true, status: "upcoming", button: "Start Pool" },
    { canProgress: true, status: "active", button: "End Pool" },
    { canProgress: true, status: "ended", button: null },
    { canProgress: false, status: "upcoming", button: null },
    { canProgress: false, status: "active", button: null },
  ] as const)("canProgress=$canProgress status=$status shows $button", ({ canProgress, status, button }) => {
    renderList(status, false, canProgress);

    for (const name of ["Start Pool", "End Pool"]) {
      expect(Boolean(screen.queryByRole("button", { name }))).toBe(name === button);
    }
  });

  it.each([
    { status: "upcoming", button: "Start Pool", path: "/pools/p1/start", toast: "Pool started" },
    { status: "active", button: "End Pool", path: "/pools/p1/end", toast: "Pool ended" },
  ] as const)("$button posts to $path and refreshes", async ({ status, button, path, toast }) => {
    apiRequestMock.mockResolvedValue({});
    renderList(status, false, true);

    fireEvent.click(screen.getByRole("button", { name: button }));

    expect(await screen.findByText(toast)).toBeInTheDocument();
    expect(apiRequestMock).toHaveBeenCalledWith(path, { method: "POST" });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("shows the refusal when the pool can't start", async () => {
    apiRequestMock.mockRejectedValue(new Error("this pool has already started"));
    renderList("upcoming", false, true);

    fireEvent.click(screen.getByRole("button", { name: "Start Pool" }));

    expect(await screen.findByText("this pool has already started")).toBeInTheDocument();
  });

  it("deletes the pool on confirm and refreshes", async () => {
    apiRequestMock.mockResolvedValue({});
    renderList("upcoming", true);

    fireEvent.click(screen.getByRole("button", { name: "Delete pool" }));
    fireEvent.click(await screen.findByRole("button", { name: "Confirm" }));

    expect(await screen.findByText("Pool deleted")).toBeInTheDocument();
    expect(apiRequestMock).toHaveBeenCalledWith("/pools/p1", { method: "DELETE" });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("shows the error and does not refresh when the delete fails", async () => {
    apiRequestMock.mockRejectedValue(new Error("pool has bouts"));
    renderList("upcoming", true);

    fireEvent.click(screen.getByRole("button", { name: "Delete pool" }));
    fireEvent.click(await screen.findByRole("button", { name: "Confirm" }));

    expect(await screen.findByText("pool has bouts")).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });
});
