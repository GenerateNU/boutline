import { fireEvent, render, screen } from "@testing-library/react";

import { RefereeCard } from "@/features/referee/components/referee-card";
import { RefereeAssignment, RefereeResponse } from "@/features/referee/types/referee";
import { formatTimeLabel } from "@/features/event/lib/event-schedule";

const START_TIME = "2026-05-01T09:00:00";

const ASSIGNMENT: RefereeAssignment = {
  bout_id: "b1",
  bout_status: "upcoming",
  event_id: "e1",
  event_name: "Men's Epee",
  pool_id: "p1",
  pool_number: 1,
  pool_referee: false,
  round_size: null,
  bout_number: 4,
  bout_count: 6,
  strip: "Strip 3",
  start_time: START_TIME,
  fencers: [
    { competitor_id: "c1", first_name: "Ana", last_name: "Diaz", club: "Alliance", score: 5 },
    { competitor_id: "c2", first_name: "Lee", last_name: "Park", club: null, score: null },
  ],
};

const REFEREE: RefereeResponse = {
  user_id: "u1",
  tournament_id: "t1",
  role: "referee",
  first_name: "Yan",
  last_name: "Wang",
  status: "available",
  assignment: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

function renderCard(referee: Partial<RefereeResponse> = {}, props: { editing?: boolean; canManage?: boolean } = {}) {
  const onAssign = jest.fn();
  const onRemove = jest.fn();
  const onUnassign = jest.fn();
  render(
    <ul>
      <RefereeCard
        tournamentId="t1"
        referee={{ ...REFEREE, ...referee }}
        editing={props.editing ?? false}
        canManage={props.canManage ?? true}
        onAssign={onAssign}
        onUnassign={onUnassign}
        onRemove={onRemove}
      />
    </ul>,
  );
  return { onAssign, onRemove, onUnassign };
}

function expand() {
  fireEvent.click(screen.getByRole("button", { name: /yan wang/i }));
}

describe("RefereeCard", () => {
  it.each([
    { status: "available", label: "Available" },
    { status: "scheduled", label: "Scheduled" },
    { status: "occupied", label: "Occupied" },
  ] as const)("shows the $status badge", ({ status, label }) => {
    renderCard({ status });

    expect(screen.getByText("Yan Wang")).toBeInTheDocument();
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it.each([
    { name: "strip and time", patch: {}, text: `Strip 3 · ${formatTimeLabel(START_TIME)}` },
    { name: "time only", patch: { strip: null }, text: formatTimeLabel(START_TIME) },
    { name: "strip only", patch: { start_time: null }, text: "Strip 3" },
  ])("shows $name beside the badge", ({ patch, text }) => {
    renderCard({ status: "scheduled", assignment: { ...ASSIGNMENT, ...patch } });

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("shows no schedule line without an assignment", () => {
    renderCard();

    expect(screen.queryByText(/strip/i)).not.toBeInTheDocument();
  });

  it.each([
    { name: "managers", canManage: true, assign: true },
    { name: "read-only users", canManage: false, assign: false },
  ])("handles an unassigned referee for $name", ({ canManage, assign }) => {
    const { onAssign } = renderCard({}, { canManage });
    expand();

    if (!assign) {
      expect(screen.getByText("Not assigned to a bout.")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Assign" })).not.toBeInTheDocument();
      return;
    }
    fireEvent.click(screen.getByRole("button", { name: "Assign" }));
    expect(onAssign).toHaveBeenCalledTimes(1);
  });

  it.each([
    { name: "pool bout", patch: {}, label: "Pool 1 · Bout 4 of 6" },
    {
      name: "tableau bout",
      patch: { pool_id: null, pool_number: null, round_size: 8 },
      label: "Table of 8 · Bout 4 of 6",
    },
    {
      name: "semi-final",
      patch: { pool_id: null, pool_number: null, round_size: 4 },
      label: "Semi-finals · Bout 4 of 6",
    },
  ])("labels a $name", ({ patch, label }) => {
    renderCard({ status: "scheduled", assignment: { ...ASSIGNMENT, ...patch } });
    expand();

    expect(screen.getByText("Men's Epee")).toBeInTheDocument();
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("lists the bout's fencers, clubs and scores", () => {
    renderCard({ status: "scheduled", assignment: ASSIGNMENT });
    expand();

    expect(screen.getByText("Ana Diaz")).toBeInTheDocument();
    expect(screen.getByText("Alliance")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("Lee Park")).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("links View Pool and reassigns", () => {
    const { onAssign } = renderCard({ status: "scheduled", assignment: ASSIGNMENT });
    expand();

    expect(screen.getByRole("link", { name: "View Pool" })).toHaveAttribute(
      "href",
      "/admin/tournaments/t1/events/e1/pools/p1",
    );
    fireEvent.click(screen.getByRole("button", { name: "Reassign" }));
    expect(onAssign).toHaveBeenCalledTimes(1);
  });

  it("unassigns from an assigned card", () => {
    const { onUnassign } = renderCard({ status: "scheduled", assignment: ASSIGNMENT });
    expand();

    fireEvent.click(screen.getByRole("button", { name: "Unassign" }));
    expect(onUnassign).toHaveBeenCalledTimes(1);
  });

  it("omits View Pool without a pool", () => {
    renderCard({ status: "scheduled", assignment: { ...ASSIGNMENT, pool_id: null } });
    expand();

    expect(screen.queryByRole("link", { name: "View Pool" })).not.toBeInTheDocument();
  });

  it("hides Reassign when read-only", () => {
    renderCard({ status: "scheduled", assignment: ASSIGNMENT }, { canManage: false });
    expand();

    expect(screen.getByRole("link", { name: "View Pool" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reassign" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Unassign" })).not.toBeInTheDocument();
  });

  it.each([
    { editing: true, shown: true },
    { editing: false, shown: false },
  ])("remove button shown=$shown when editing=$editing", ({ editing, shown }) => {
    const { onAssign, onRemove } = renderCard({}, { editing });
    const button = screen.queryByRole("button", { name: "Remove Yan Wang" });

    expect(!!button).toBe(shown);
    if (!button) {
      return;
    }
    fireEvent.click(button);
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onAssign).not.toHaveBeenCalled();
    expect(screen.queryByText("Not assigned to a bout.")).not.toBeInTheDocument();
  });
});
