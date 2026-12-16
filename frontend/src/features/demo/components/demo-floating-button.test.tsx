import { fireEvent, render, screen } from "@testing-library/react";
import { DemoFloatingButton } from "./demo-floating-button";
import { FloatingPosition } from "@/lib/demo/floating-position";

// jsdom has no PointerEvent, so clientX/Y would be lost.
window.PointerEvent ??= class extends MouseEvent {} as typeof PointerEvent;

function setup(position: FloatingPosition = { side: "right", topRatio: 0.5 }) {
  const onOpen = jest.fn();
  const onPositionChange = jest.fn();
  render(
    <DemoFloatingButton position={position} onPositionChange={onPositionChange} onOpen={onOpen} />,
  );
  return { button: screen.getByRole("button", { name: "Demo tools" }), onOpen, onPositionChange };
}

describe("DemoFloatingButton", () => {
  it("opens on a tap", () => {
    const { button, onOpen, onPositionChange } = setup();
    fireEvent.pointerDown(button, { clientX: 990, clientY: 400 });
    fireEvent.pointerUp(button, { clientX: 992, clientY: 401 });
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onPositionChange).not.toHaveBeenCalled();
  });

  it("opens on a keyboard click", () => {
    const { button, onOpen } = setup();
    fireEvent.click(button, { detail: 0 });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("drags to the other side without opening", () => {
    const { button, onOpen, onPositionChange } = setup();
    fireEvent.pointerDown(button, { clientX: 990, clientY: 400 });
    fireEvent.pointerMove(button, { clientX: 500, clientY: 300 });
    fireEvent.pointerMove(button, { clientX: 100, clientY: 200 });
    fireEvent.pointerUp(button, { clientX: 100, clientY: 200 });
    expect(onOpen).not.toHaveBeenCalled();
    expect(onPositionChange).toHaveBeenCalledTimes(1);
    expect(onPositionChange.mock.calls[0][0].side).toBe("left");
  });

  it("exposes the side", () => {
    expect(setup({ side: "left", topRatio: 0.2 }).button).toHaveAttribute("data-side", "left");
  });

  it.each([
    ["ArrowLeft", { side: "left", topRatio: 0.5 }],
    ["ArrowDown", { side: "right", topRatio: 0.55 }],
    ["ArrowUp", { side: "right", topRatio: 0.45 }],
  ])("%s reports the new position", (key, expected) => {
    const { button, onPositionChange } = setup();
    fireEvent.keyDown(button, { key });
    const [reported] = onPositionChange.mock.calls[0];
    expect(reported.side).toBe(expected.side);
    expect(reported.topRatio).toBeCloseTo(expected.topRatio);
  });
});
