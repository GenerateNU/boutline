import { fireEvent, render, screen } from "@testing-library/react";

import { SelectionBar } from "@/components/primitives/selection-bar";

describe("SelectionBar", () => {
  it("shows the count and its actions", () => {
    render(
      <SelectionBar count={3} onClear={jest.fn()}>
        <button>Remove</button>
      </SelectionBar>,
    );

    const bar = screen.getByRole("region", { name: "Selection" });
    expect(bar).toHaveTextContent("3 selected");
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
  });

  it("clears with the X button", () => {
    const onClear = jest.fn();
    render(
      <SelectionBar count={1} onClear={onClear}>
        <button>Remove</button>
      </SelectionBar>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
