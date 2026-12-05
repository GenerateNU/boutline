import { render, screen } from "@testing-library/react";

import { EventStartTimes } from "@/features/event/components/event-start-times";

describe("EventStartTimes", () => {
  it.each([
    { case: "no times", startTime: null, startedAt: null, scheduled: "Time TBC", started: null },
    { case: "scheduled only", startTime: "2026-10-05T13:00:00Z", startedAt: null, scheduled: /1:00\sPM/, started: null },
    {
      case: "scheduled and started",
      startTime: "2026-10-05T13:00:00Z",
      startedAt: "2026-10-05T13:12:00Z",
      scheduled: /1:00\sPM/,
      started: /Started at 1:12\sPM/,
    },
  ])("shows $case", ({ startTime, startedAt, scheduled, started }) => {
    render(<EventStartTimes startTime={startTime} startedAt={startedAt} />);

    expect(screen.getByText(scheduled)).toBeInTheDocument();
    if (started) {
      expect(screen.getByText(started)).toBeInTheDocument();
    } else {
      expect(screen.queryByText(/Started at/)).not.toBeInTheDocument();
    }
  });
});
