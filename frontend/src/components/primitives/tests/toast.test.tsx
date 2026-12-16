import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";

import { Toaster, useToast } from "@/components/primitives/toast";
import type { ToastOptions } from "@/components/primitives/toast";

function Harness({ options }: { options: ToastOptions }) {
  const { toast } = useToast();
  return <button onClick={() => toast(options)}>Show</button>;
}

function Wrapper() {
  const [undone, setUndone] = useState(false);
  return (
    <Toaster>
      <Harness
        options={{
          description: "Pins saved",
          action: {
            label: "Undo",
            altText: "Undo pin save",
            onClick: () => setUndone(true),
          },
        }}
      />
      {undone && <p>Undone</p>}
    </Toaster>
  );
}

describe("Toast", () => {
  it("runs the action's onClick", () => {
    render(<Wrapper />);
    fireEvent.click(screen.getByRole("button", { name: "Show" }));
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    expect(screen.getByText("Undone")).toBeTruthy();
  });
});
