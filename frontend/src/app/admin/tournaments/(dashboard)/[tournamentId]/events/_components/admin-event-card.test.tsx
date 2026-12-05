import { fireEvent, render, screen } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import type { EventStatus, TournamentEvent } from "@/features/event/types/event";
import { apiRequest } from "@/services/api-request";

import { AdminEventCard } from "./admin-event-card";

const mockRefresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mockRefresh }) }));
jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const mockApiRequest = jest.mocked(apiRequest);

const EVENT: TournamentEvent = {
  id: "e1",
  tournament_id: "t1",
  format: "pool_then_direct_elimination",
  name: "Cadet Men's Épée",
  status: "upcoming",
  type: null,
  weapon: null,
  gender: null,
  age_category: null,
  rating_limit: null,
  qualifier: false,
  start_time: "2026-10-19T08:00:00Z",
  started_at: null,
  completed_at: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

function renderCard({
  status = "upcoming",
  editing = false,
  startedAt = null,
}: { status?: EventStatus; editing?: boolean; startedAt?: string | null } = {}) {
  render(
    <Toaster>
      <AdminEventCard event={{ ...EVENT, status, started_at: startedAt }} competitorCount={7} editing={editing} />
    </Toaster>,
  );
}

function confirmDelete() {
  renderCard({ editing: true });
  fireEvent.click(screen.getByRole("button", { name: "Delete Cadet Men's Épée" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
}

describe("AdminEventCard", () => {
  beforeEach(() => {
    mockRefresh.mockClear();
    mockApiRequest.mockReset();
  });

  it("shows the event's start time and competitor count", () => {
    renderCard();

    expect(screen.getByRole("heading", { name: "Cadet Men's Épée" })).toBeInTheDocument();
    expect(screen.getByText(/8:00\sAM/)).toBeInTheDocument();
    expect(screen.getByText("7 competitors")).toBeInTheDocument();
  });

  it.each([
    { case: "not started", startedAt: null, shown: false },
    { case: "started", startedAt: "2026-10-19T08:07:00Z", shown: true },
  ])("shows the actual start only when $case", ({ startedAt, shown }) => {
    renderCard({ status: "active", startedAt });

    expect(screen.getByText(/8:00\sAM/)).toBeInTheDocument();
    expect(screen.queryByText(/Started at 8:07\sAM/) !== null).toBe(shown);
  });

  it.each([
    { case: "an upcoming event", status: "upcoming" as const, label: "View Event", href: "/admin/tournaments/t1/events/e1" },
    { case: "an active event", status: "active" as const, label: "View Event", href: "/admin/tournaments/t1/events/e1" },
    { case: "an ended event", status: "ended" as const, label: "View Results", href: "/tournaments/t1/events/e1/results" },
  ])("links $case to $label", ({ status, label, href }) => {
    renderCard({ status });

    expect(screen.getByRole("link", { name: label })).toHaveAttribute("href", href);
    expect(screen.queryByRole("button", { name: /Delete/ })).not.toBeInTheDocument();
  });

  it.each([
    { case: "an upcoming event", status: "upcoming" as const, disabled: false },
    { case: "an active event", status: "active" as const, disabled: true },
    { case: "an ended event", status: "ended" as const, disabled: true },
  ])("in edit mode, offers delete only for upcoming events: $case", ({ status, disabled }) => {
    renderCard({ status, editing: true });

    fireEvent.click(screen.getByRole("button", { name: "Delete Cadet Men's Épée" }));

    expect(screen.queryByRole("dialog", { name: "Delete Event?" }) !== null).toBe(!disabled);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it.each([
    {
      case: "confirms and refreshes on success",
      result: () => Promise.resolve(undefined),
      message: "Deleted Cadet Men's Épée",
      refreshes: 1,
    },
    {
      case: "shows the backend error and does not refresh on failure",
      result: () => Promise.reject(new Error("only an upcoming event can be deleted")),
      message: "only an upcoming event can be deleted",
      refreshes: 0,
    },
  ])("on Confirm, $case", async ({ result, message, refreshes }) => {
    mockApiRequest.mockImplementation(result);

    confirmDelete();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(mockRefresh).toHaveBeenCalledTimes(refreshes);
    expect(mockApiRequest).toHaveBeenCalledWith("/events/e1", { method: "DELETE" });
  });
});
