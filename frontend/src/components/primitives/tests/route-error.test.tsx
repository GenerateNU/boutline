import { fireEvent, render, screen } from "@testing-library/react";

import { RouteError } from "@/components/primitives/route-error";

describe("RouteError", () => {
  it("Shows the fixed message", () => {
    render(<RouteError retry={() => {}} />);

    expect(screen.getByRole("alert").textContent).toBe(
      "This page couldn't load. Check your connection and try again.",
    );
  });

  it("Runs retry when Try again is clicked", () => {
    const retry = jest.fn();
    render(<RouteError retry={retry} />);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledTimes(1);
  });
});
