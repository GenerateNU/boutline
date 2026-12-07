import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { JoinCode } from "./join-code";

function mockClipboard(writeText: jest.Mock) {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
}

describe("JoinCode", () => {
  it("shows the code and announces Copied after copying it", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    mockClipboard(writeText);
    render(<JoinCode code="ABC123" />);

    expect(screen.getByText("ABC123")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    fireEvent.click(screen.getByRole("button", { name: "Copy join code" }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Copied"));
    expect(writeText).toHaveBeenCalledWith("ABC123");
  });

  it("does not announce Copied when the clipboard write fails", async () => {
    const writeText = jest.fn().mockRejectedValue(new Error("denied"));
    mockClipboard(writeText);
    render(<JoinCode code="ABC123" />);

    fireEvent.click(screen.getByRole("button", { name: "Copy join code" }));

    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
