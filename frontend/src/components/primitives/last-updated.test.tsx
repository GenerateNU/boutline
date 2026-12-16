import { act, render, screen } from "@testing-library/react";

import { LastUpdated } from "@/components/primitives/last-updated";

const NOW = new Date("2026-01-01T12:00:00Z").getTime();

describe("LastUpdated", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("reads just now before the first response", () => {
    render(<LastUpdated updatedAt={null} failing={false} />);

    expect(screen.getByText("Updated just now")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("counts up as time passes", () => {
    render(<LastUpdated updatedAt={NOW} failing={false} />);

    expect(screen.getByText("Updated just now")).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(12_000);
    });
    expect(screen.getByText("Updated 10s ago")).toBeInTheDocument();
  });

  it("flags a failing refresh and announces it once", () => {
    render(<LastUpdated updatedAt={NOW - 30_000} failing />);

    expect(screen.getByText("Updated 30s ago")).toBeInTheDocument();
    expect(screen.getByText(/Couldn't refresh/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Live updates paused, retrying");
  });
});
