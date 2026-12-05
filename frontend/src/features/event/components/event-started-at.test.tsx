import { render, screen } from "@testing-library/react";

import { EventStartedAt } from "@/features/event/components/event-started-at";

describe("EventStartedAt", () => {
  it.each([
    { startedAt: null, want: null },
    { startedAt: "2026-10-05T13:12:00Z", want: /Started at 1:12\sPM/ },
  ])("renders $startedAt", ({ startedAt, want }) => {
    const { container } = render(<EventStartedAt startedAt={startedAt} />);

    if (want) {
      expect(screen.getByText(want)).toBeInTheDocument();
    } else {
      expect(container).toBeEmptyDOMElement();
    }
  });
});
