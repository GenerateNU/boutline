import { fireEvent, render, screen } from "@testing-library/react";

import { ErrorState } from "@/components/primitives/error-state";

describe("ErrorState", () => {
  it("Shows the message as an alert", () => {
    render(<ErrorState message="Nope" retry={() => {}} />);

    expect(screen.getByRole("alert").textContent).toBe("Nope");
  });

  it.each([
    { pending: false, disabled: false },
    { pending: true, disabled: true },
  ])(
    "Try again disabled=$disabled when pending=$pending",
    ({ pending, disabled }) => {
      render(<ErrorState message="Nope" retry={() => {}} pending={pending} />);

      expect(
        (screen.getByRole("button", { name: "Try again" }) as HTMLButtonElement)
          .disabled,
      ).toBe(disabled);
    },
  );

  it("Runs retry when Try again is clicked", () => {
    const retry = jest.fn();
    render(<ErrorState message="Nope" retry={retry} />);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledTimes(1);
  });
});
