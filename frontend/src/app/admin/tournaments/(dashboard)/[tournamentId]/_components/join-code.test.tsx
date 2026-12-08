import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";

import { JoinCode } from "./join-code";

function mockClipboard(writeText: jest.Mock) {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
}

function renderJoinCode() {
  render(
    <Toaster>
      <JoinCode code="ABC123" />
    </Toaster>,
  );
}

describe("JoinCode", () => {
  it("shows the code and announces Copied after copying it", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    mockClipboard(writeText);
    renderJoinCode();

    expect(screen.getByText("ABC123")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    fireEvent.click(screen.getByRole("button", { name: "Copy join code" }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Copied"));
    expect(writeText).toHaveBeenCalledWith("ABC123");
  });

  it("shows an error toast instead of Copied when the clipboard write fails", async () => {
    const writeText = jest.fn().mockRejectedValue(new Error("denied"));
    mockClipboard(writeText);
    renderJoinCode();

    fireEvent.click(screen.getByRole("button", { name: "Copy join code" }));

    expect(await screen.findByText("Couldn't copy the join code")).toBeInTheDocument();
    expect(screen.queryByText("Copied")).not.toBeInTheDocument();
  });
});
