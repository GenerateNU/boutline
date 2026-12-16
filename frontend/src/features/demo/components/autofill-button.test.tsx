import { act, fireEvent, render, screen } from "@testing-library/react";

import { AutofillButton } from "./autofill-button";

const mockFlag = { DEMO_TOOLS_ENABLED: true };
jest.mock("../../../lib/demo/demo-tools-enabled", () => ({
  get DEMO_TOOLS_ENABLED() {
    return mockFlag.DEMO_TOOLS_ENABLED;
  },
}));

describe("AutofillButton", () => {
  beforeEach(() => {
    mockFlag.DEMO_TOOLS_ENABLED = true;
  });

  it("calls onAutofill when pressed", () => {
    const onAutofill = jest.fn();
    render(<AutofillButton onAutofill={onAutofill} />);

    fireEvent.click(screen.getByRole("button", { name: "Autofill" }));

    expect(onAutofill).toHaveBeenCalledTimes(1);
  });

  it("is disabled while an async fill is pending", async () => {
    let finish = () => {};
    const onAutofill = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    render(<AutofillButton onAutofill={onAutofill} />);

    fireEvent.click(screen.getByRole("button", { name: "Autofill" }));
    expect(await screen.findByRole("button", { name: "Autofill" })).toBeDisabled();

    await act(async () => finish());
    expect(screen.getByRole("button", { name: "Autofill" })).toBeEnabled();
  });

  it("renders nothing when demo tools are off", () => {
    mockFlag.DEMO_TOOLS_ENABLED = false;
    render(<AutofillButton onAutofill={jest.fn()} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
