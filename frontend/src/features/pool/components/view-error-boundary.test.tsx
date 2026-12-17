import { render, screen } from "@testing-library/react";

import { ViewErrorBoundary } from "./view-error-boundary";

function Broken(): React.ReactNode {
  throw new Error("GET /events/e1/pool-stage-results: Request failed with status 500");
}

describe("ViewErrorBoundary", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("shows a retry in place of a view that fails, leaving what's outside it", () => {
    render(
      <>
        <nav>Pools · Pool Results</nav>
        <ViewErrorBoundary label="Pool results">
          <Broken />
        </ViewErrorBoundary>
      </>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Pool results couldn't load.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByText("Pools · Pool Results")).toBeInTheDocument();
  });

  it("renders the view when nothing fails", () => {
    render(
      <ViewErrorBoundary label="Pools">
        <p>Pool 1</p>
      </ViewErrorBoundary>,
    );

    expect(screen.getByText("Pool 1")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
