import { act, fireEvent, render, screen } from "@testing-library/react";

import { CalendarButton } from "@/features/tournament/components/calendar-button";

const replace = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/tournaments",
  useSearchParams: () => new URLSearchParams("date=2026-10-05"),
}));

async function pickOctober9() {
  render(<CalendarButton submitLabel="Show Tournaments" />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Calendar" }));
  });
  fireEvent.click(screen.getByRole("button", { name: /October 9/ }));
}

describe("CalendarButton", () => {
  beforeEach(() => replace.mockClear());

  it("shows a framed toggle as pressed while a day is picked", () => {
    render(<CalendarButton framed />);

    expect(screen.getByRole("button", { name: "Calendar" })).toHaveAttribute("aria-pressed", "true");
  });

  it("applies the picked day on Show Tournaments", async () => {
    await pickOctober9();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));
    });

    expect(replace.mock.calls[0][0]).toContain("date=2026-10-09");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("leaves the filter alone when closed without applying", async () => {
    await pickOctober9();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
    });

    expect(replace).not.toHaveBeenCalled();
  });

  it("keeps the selected day when it's clicked again", async () => {
    render(<CalendarButton submitLabel="Show Tournaments" />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Calendar" }));
    });
    fireEvent.click(screen.getByRole("button", { name: /October 5/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));
    });

    expect(replace.mock.calls[0][0]).toContain("date=2026-10-05");
  });

  it("marks event days with a dot and uses the given submit label", async () => {
    render(<CalendarButton submitLabel="Show Events" eventDays={["2026-10-09"]} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Calendar" }));
    });

    const marked = screen.getByRole("button", { name: /October 9/ });
    const unmarked = screen.getByRole("button", { name: /October 8/ });
    expect(marked.querySelector("span")).toBeInTheDocument();
    expect(unmarked.querySelector("span")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show Events" })).toBeInTheDocument();
  });

  it("with only event days, disables the rest and opens on the default day over an unlisted URL date", async () => {
    render(<CalendarButton onlyEventDays defaultDay="2026-10-09" eventDays={["2026-10-09"]} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Calendar" }));
    });

    expect(screen.getByRole("button", { name: /October 9/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /October 9/ })).toHaveAttribute("data-selected", "true");
    expect(screen.getByRole("button", { name: /October 5/ })).toBeDisabled();
  });

  it("with only event days, closes without applying when the fallback day isn't one", async () => {
    render(<CalendarButton onlyEventDays submitLabel="Show Events" eventDays={["2000-01-01"]} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Calendar" }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Show Events" }));
    });

    expect(replace).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
