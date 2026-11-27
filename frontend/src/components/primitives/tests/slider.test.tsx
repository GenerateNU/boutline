import { render, screen } from "@testing-library/react";

import { Slider } from "../slider";

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub;

describe("Slider", () => {
  it.each([
    { name: "unit labels", props: { unit: "MI" }, present: ["0 MI", "100 MI"], absent: ["50"] },
    { name: "value bubble", props: { showValue: true, defaultValue: [50] }, present: ["50"], absent: ["0 MI", "100 MI"] },
    { name: "plain", props: { defaultValue: [50] }, present: [], absent: ["50", "0 MI", "100 MI"] },
  ])("$name", ({ props, present, absent }) => {
    render(<Slider {...props} />);
    for (const text of present) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    for (const text of absent) {
      expect(screen.queryByText(text)).not.toBeInTheDocument();
    }
  });

  it("names the thumb, which is the element holding the slider role", () => {
    render(<Slider aria-label="Distance" defaultValue={[25]} />);

    const thumb = screen.getByRole("slider", { name: "Distance" });
    expect(thumb).toBeInTheDocument();
    expect(thumb).not.toHaveAttribute("aria-disabled", "true");
  });

  it("announces the disabled state on the thumb, not just the wrapper", () => {
    render(<Slider aria-label="Distance" defaultValue={[25]} disabled />);

    expect(screen.getByRole("slider", { name: "Distance" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});
