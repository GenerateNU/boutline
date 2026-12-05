import { render, screen } from "@testing-library/react";

import type { TournamentEvent } from "@/features/event/types/event";

import { EventDashboardHeader } from "./event-dashboard-header";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), back: jest.fn() }) }));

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
  start_time: null,
  started_at: null,
  completed_at: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

describe("EventDashboardHeader", () => {
  it.each([
    { count: 0, text: "0 competitors" },
    { count: 1, text: "1 competitor" },
    { count: 5, text: "5 competitors" },
    { count: null, text: null },
  ])("renders $text for a count of $count", ({ count, text }) => {
    render(<EventDashboardHeader event={EVENT} competitorCount={count} />);

    expect(screen.getByRole("heading", { name: "Cadet Men's Épée" })).toBeInTheDocument();
    if (text) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(screen.queryByText(/competitor/) !== null).toBe(text !== null);
  });
});
