import { act, fireEvent, render, screen } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import type { RefereeAssignment, RefereeResponse } from "@/features/referee/types/referee";
import { installFakeIntersectionObserver, reachListEnd } from "@/lib/hooks/fixtures/fake-intersection-observer";
import { apiRequest } from "@/services/api-request";

import type { EventPools } from "../_services/get-tournament-pools";
import { RefereeRoster } from "./referee-roster";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));
// The modal's own behavior is tested beside it; here only the target the roster seeds it with matters.
jest.mock("./assign-referee-modal", () => ({
  AssignRefereeModal: ({ initial, open }: { initial: unknown; open: boolean }) =>
    open ? <p data-testid="assign-initial">{JSON.stringify(initial)}</p> : null,
}));

const apiRequestMock = jest.mocked(apiRequest);

const ASSIGNMENT: RefereeAssignment = {
  bout_id: "b-1",
  bout_status: "upcoming",
  event_id: "e-1",
  event_name: "Men's Foil",
  pool_id: "p-1",
  pool_number: 1,
  pool_referee: false,
  round_size: 6,
  bout_number: 1,
  bout_count: 15,
  strip: "A1",
  start_time: "2026-01-01T10:00:00Z",
  fencers: [],
};

const EVENTS: EventPools[] = [
  {
    id: "e-1",
    name: "Men's Foil",
    pools: [
      {
        id: "p-1",
        label: "Pool 1",
        open: true,
        referee: null,
        bouts: [
          { id: "b-1", label: "Bout 1", upcoming: true, referee: null },
          { id: "b-2", label: "Bout 2", upcoming: false, referee: null },
        ],
      },
      { id: "p-2", label: "Pool 2", open: false, referee: null, bouts: [{ id: "b-3", label: "Bout 3", upcoming: true, referee: null }] },
    ],
  },
];

function referee(user_id: string, first_name: string, last_name: string, assignment: RefereeAssignment | null): RefereeResponse {
  return {
    user_id,
    tournament_id: "t-1",
    role: "referee",
    first_name,
    last_name,
    status: assignment ? "scheduled" : "available",
    assignment,
    created_at: "",
    updated_at: "",
  };
}

const REFEREES = [referee("u-1", "Ana", "Diaz", ASSIGNMENT), referee("u-2", "Yan", "Wang", null)];

function renderRoster(referees: RefereeResponse[], canManage = true, total = referees.length) {
  render(
    <Toaster>
      <RefereeRoster
        tournamentId="t-1"
        referees={referees}
        total={total}
        pageSize={1}
        filters={{ query: "an", pool: "p-1" }}
        events={EVENTS}
        canManage={canManage}
        emptyMessage="No referees yet."
      />
    </Toaster>,
  );
}

function clickRemove(name: string) {
  fireEvent.click(screen.getByRole("button", { name: "Edit Mode" }));
  fireEvent.click(screen.getByRole("button", { name: `Remove ${name}` }));
}

async function confirmRemove() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
  });
}

describe("RefereeRoster", () => {
  beforeAll(installFakeIntersectionObserver);

  beforeEach(() => {
    refresh.mockClear();
    apiRequestMock.mockReset();
    apiRequestMock.mockResolvedValue(undefined);
  });

  it.each([
    { name: "one card per referee", referees: REFEREES, texts: ["Ana Diaz", "Yan Wang"] },
    { name: "the empty message", referees: [], texts: ["No referees yet."] },
  ])("renders $name", ({ referees, texts }) => {
    renderRoster(referees);

    texts.forEach((text) => expect(screen.getByText(text)).toBeInTheDocument());
    expect(screen.queryAllByRole("listitem")).toHaveLength(referees.length);
  });

  it("shows a referee the roster without Add, Edit Mode or Remove", () => {
    renderRoster(REFEREES, false);

    expect(screen.getByText("Ana Diaz")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Referees" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Mode" })).not.toBeInTheDocument();
  });

  it("toggles trash buttons and hides Add Referees in edit mode", () => {
    renderRoster(REFEREES);

    expect(screen.getByRole("button", { name: "Add Referees" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove Ana Diaz" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit Mode" }));

    expect(screen.getByRole("button", { name: "Remove Ana Diaz" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Yan Wang" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Referees" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Exit Edit Mode" }));

    expect(screen.queryByRole("button", { name: "Remove Ana Diaz" })).not.toBeInTheDocument();
  });

  it("asks before removing, and Cancel keeps the referee", () => {
    renderRoster(REFEREES);

    clickRemove("Ana Diaz");

    expect(screen.getByRole("dialog", { name: "Remove Ana Diaz?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it.each([
    { name: "removes the referee once confirmed", error: undefined, toast: "Removed Ana Diaz" },
    { name: "shows the error when the remove fails", error: new Error("boom"), toast: "boom" },
  ])("$name", async ({ error, toast }) => {
    if (error) {
      apiRequestMock.mockRejectedValue(error);
    }
    renderRoster(REFEREES);

    clickRemove("Ana Diaz");
    await confirmRemove();

    expect(apiRequestMock).toHaveBeenCalledWith("/tournaments/t-1/users/u-1", { method: "DELETE" });
    expect(screen.getByText(toast)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    { name: "keeps an upcoming bout", assignment: ASSIGNMENT, target: { eventId: "e-1", poolId: "p-1", boutId: "b-1" } },
    {
      name: "drops a bout that is no longer upcoming",
      assignment: { ...ASSIGNMENT, bout_id: "b-2", bout_status: "active" as const },
      target: { eventId: "e-1", poolId: "p-1", boutId: "" },
    },
    {
      name: "drops an ended pool and its bout",
      assignment: { ...ASSIGNMENT, pool_id: "p-2", bout_id: "b-3" },
      target: { eventId: "e-1", poolId: "", boutId: "" },
    },
    {
      name: "drops an unknown event",
      assignment: { ...ASSIGNMENT, event_id: "gone" },
      target: { eventId: "", poolId: "", boutId: "" },
    },
    {
      name: "leaves the bout out for the pool's own referee",
      assignment: { ...ASSIGNMENT, pool_referee: true },
      target: { eventId: "e-1", poolId: "p-1", boutId: "" },
    },
  ])("Reassign $name", ({ assignment, target }) => {
    renderRoster([referee("u-1", "Ana", "Diaz", assignment)]);

    fireEvent.click(screen.getByRole("button", { name: /Ana Diaz/ }));
    fireEvent.click(screen.getByRole("button", { name: /Reassign/ }));

    expect(JSON.parse(screen.getByTestId("assign-initial").textContent ?? "")).toEqual(target);
  });

  it.each([
    { name: "their bout", assignment: ASSIGNMENT, path: "/bouts/b-1" },
    { name: "the whole pool they referee", assignment: { ...ASSIGNMENT, pool_referee: true }, path: "/pools/p-1" },
  ])("Unassign clears $name once confirmed", async ({ assignment, path }) => {
    renderRoster([referee("u-1", "Ana", "Diaz", assignment)]);

    fireEvent.click(screen.getByRole("button", { name: /Ana Diaz/ }));
    fireEvent.click(screen.getByRole("button", { name: "Unassign" }));
    expect(screen.getByRole("dialog", { name: "Unassign Ana Diaz from Men's Foil?" })).toBeInTheDocument();
    await confirmRemove();

    expect(apiRequestMock).toHaveBeenCalledWith(
      path,
      expect.objectContaining({ method: "PATCH", body: JSON.stringify({ referee_id: "" }) }),
    );
    expect(screen.getByText("Unassigned Ana Diaz")).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  it("Assign opens with an empty target", () => {
    renderRoster([REFEREES[1]]);

    fireEvent.click(screen.getByRole("button", { name: /Yan Wang/ }));
    fireEvent.click(screen.getByRole("button", { name: "Assign" }));

    expect(JSON.parse(screen.getByTestId("assign-initial").textContent ?? "")).toEqual({
      eventId: "",
      poolId: "",
      boutId: "",
    });
  });

  it("loads the next page with the same filters as the end scrolls into view", async () => {
    apiRequestMock.mockResolvedValue({ data: [REFEREES[1]], total: 2, limit: 1, offset: 1 });
    renderRoster([REFEREES[0]], true, 2);

    await reachListEnd();

    expect(apiRequestMock).toHaveBeenCalledWith("/tournaments/t-1/users?role=referee&limit=1&offset=1&q=an&pool=p-1");
    expect(screen.getByText("Ana Diaz")).toBeInTheDocument();
    expect(screen.getByText("Yan Wang")).toBeInTheDocument();
  });
});
