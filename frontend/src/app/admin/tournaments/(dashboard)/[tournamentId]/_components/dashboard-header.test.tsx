import { render, screen } from "@testing-library/react";

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: jest.fn() }) }));

import { Toaster } from "@/components/primitives/toast";
import type { Tournament } from "@/features/tournament/types/tournament";

import { DashboardHeader } from "./dashboard-header";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ back: jest.fn() }),
}));

const TOURNAMENT: Tournament = {
  id: "t1",
  name: "Northeastern Open",
  visibility: "public",
  code: "ABC123",
  status: "ended",
  created_by: "u1",
  start_time: null,
  city: "Oakland",
  country: "US",
  venue: null,
  latitude: null,
  longitude: null,
  state_code: null,
  sanctioning_authority: null,
  started_at: null,
  completed_at: null,
  created_at: "2026-10-06T12:00:00Z",
  updated_at: "2026-10-06T12:00:00Z",
  role: null,
};

describe("DashboardHeader", () => {
  it.each([
    {
      name: "ended with location and dates",
      tournament: TOURNAMENT,
      dates: "October 12 – October 14",
      badge: "Completed",
      present: ["Oakland", "October 12 – October 14"],
      absent: [],
    },
    {
      name: "pending with dates only",
      tournament: { ...TOURNAMENT, status: "pending", city: null } as Tournament,
      dates: "October 12",
      badge: "Scheduled",
      present: ["October 12"],
      absent: ["Oakland"],
    },
    {
      name: "pending with neither",
      tournament: { ...TOURNAMENT, status: "pending", city: null } as Tournament,
      dates: null,
      badge: "Scheduled",
      present: [],
      absent: ["Oakland", "October 12"],
    },
  ])("renders $name", ({ tournament, dates, badge, present, absent }) => {
    render(<DashboardHeader tournament={tournament} dates={dates} isAdmin={false} hasEvents />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Northeastern Open");
    expect(screen.getByText("Tournament Management Dashboard")).toBeInTheDocument();
    expect(screen.getByText(badge)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All tournaments" })).toHaveAttribute(
      "href",
      "/admin/tournaments",
    );
    for (const text of present) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    for (const text of absent) {
      expect(screen.queryByText(text)).not.toBeInTheDocument();
    }
  });

  it.each([
    { status: "pending", isAdmin: true, hasEvents: true, button: "Start Tournament", enabled: true },
    { status: "pending", isAdmin: true, hasEvents: false, button: "Start Tournament", enabled: false },
    { status: "active", isAdmin: true, hasEvents: true, button: "Complete Tournament", enabled: true },
    { status: "ended", isAdmin: true, hasEvents: true, button: null, enabled: false },
    { status: "pending", isAdmin: false, hasEvents: true, button: null, enabled: false },
    { status: "active", isAdmin: false, hasEvents: true, button: null, enabled: false },
  ])(
    "shows $button for $status when admin is $isAdmin and hasEvents is $hasEvents",
    ({ status, isAdmin, hasEvents, button, enabled }) => {
      render(
        <Toaster>
          <DashboardHeader
            tournament={{ ...TOURNAMENT, status } as Tournament}
            dates={null}
            isAdmin={isAdmin}
            hasEvents={hasEvents}
          />
        </Toaster>,
      );

      const buttons = screen.queryAllByRole("button", { name: /Tournament$/ });
      expect(buttons.map((b) => b.textContent)).toEqual(button ? [button] : []);
      if (button) {
        expect(buttons[0]).toHaveProperty("disabled", !enabled);
      }
    },
  );

  it.each([
    { visibility: "private" as const, shown: true },
    { visibility: "public" as const, shown: false },
  ])("shows the join code for a $visibility tournament: $shown", ({ visibility, shown }) => {
    render(
      <Toaster>
        <DashboardHeader tournament={{ ...TOURNAMENT, visibility }} dates={null} isAdmin={false} hasEvents />
      </Toaster>,
    );

    expect(screen.queryByText("ABC123") !== null).toBe(shown);
    expect(screen.queryByRole("button", { name: "Copy join code" }) !== null).toBe(shown);
  });
});
