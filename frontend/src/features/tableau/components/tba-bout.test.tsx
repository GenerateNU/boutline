import { render, screen } from "@testing-library/react";

import { TbaBout } from "./tba-bout";

describe("TbaBout", () => {
  it("shows TBA Location and a disabled, unpinned pin", () => {
    render(<TbaBout />);

    expect(screen.getByText("TBA Location")).toBeInTheDocument();
    const pin = screen.getByRole("button", { name: "Pin bout" });
    expect(pin).toBeDisabled();
    expect(pin).toHaveAttribute("aria-pressed", "false");
  });
});
