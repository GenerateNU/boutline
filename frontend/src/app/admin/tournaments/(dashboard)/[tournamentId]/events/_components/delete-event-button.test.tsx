import { act, fireEvent, render, screen } from "@testing-library/react";

import { DeleteEventButton } from "./delete-event-button";

const HINT = "Only events that haven't started can be deleted";

function renderButton(deletable: boolean) {
  const onDelete = jest.fn();
  render(<DeleteEventButton eventName="Senior Foil" deletable={deletable} onDelete={onDelete} />);
  return { onDelete, button: screen.getByRole("button", { name: "Delete Senior Foil" }) };
}

describe("DeleteEventButton", () => {
  afterEach(() => jest.useRealTimers());

  it("asks to delete an upcoming event", () => {
    const { onDelete, button } = renderButton(true);

    fireEvent.click(button);

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(button).not.toHaveAttribute("aria-disabled");
  });

  it("explains instead of deleting an event that has started, for a few seconds", () => {
    jest.useFakeTimers();
    const { onDelete, button } = renderButton(false);

    fireEvent.click(button);

    expect(onDelete).not.toHaveBeenCalled();
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("tooltip")).toHaveTextContent(HINT);

    act(() => jest.advanceTimersByTime(3_000));

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});
