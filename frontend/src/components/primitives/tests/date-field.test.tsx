import { render, screen } from "@testing-library/react";
import { useState } from "react";

import { DateField } from "@/components/primitives/date-field";

interface DateFieldTestProps
  extends Omit<React.ComponentProps<typeof DateField>, "label" | "value" | "onValueChange"> {
  initial?: Date;
}

function ControlledDateField({ initial, ...props }: DateFieldTestProps) {
  const [date, setDate] = useState(initial);
  return (
    <DateField
      label="Start"
      value={date}
      onValueChange={setDate}
      {...props}
    />
  );
}

describe("DateField", () => {
  it.each([
    { name: "no value", initial: undefined, text: "Select date" },
    { name: "a value", initial: new Date(2026, 9, 5), text: "Oct 5, 2026" },
  ])("shows the right text with $name", ({ initial, text }) => {
    render(<ControlledDateField initial={initial} />);
    expect(screen.getByRole("combobox", { name: "Start" })).toHaveTextContent(text);
  });

  it("flags an invalid value and points at the error", () => {
    render(
      <>
        <ControlledDateField aria-invalid aria-describedby="error" />
        <p id="error">Pick a date</p>
      </>,
    );
    const trigger = screen.getByRole("combobox", { name: "Start" });

    expect(trigger).toBeInvalid();
    expect(trigger).toHaveAccessibleDescription("Pick a date");
  });
});
