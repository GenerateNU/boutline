import { act, fireEvent, render, screen, within } from "@testing-library/react";

import { EventFilterSheet } from "@/features/event/components/event-filter-sheet";

const replace = jest.fn();
let currentParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/tournaments/t1/events",
  useSearchParams: () => currentParams,
}));

async function openSheet(eventDays?: string[]) {
  render(<EventFilterSheet eventDays={eventDays} />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Filter events" }));
  });
}

function toggle(group: string, option: string) {
  const buttons = within(screen.getByRole("radiogroup", { name: group }));
  fireEvent.click(buttons.getByRole("radio", { name: option }));
}

describe("EventFilterSheet", () => {
  beforeEach(() => {
    replace.mockClear();
    currentParams = new URLSearchParams();
  });

  it("lists the sections in order", async () => {
    await openSheet();

    const labels = screen
      .getAllByText(/^(Weapon|Age Category|Gender|Event Status|Event Type)$/)
      .map((node) => node.textContent);
    expect(labels).toEqual(["Weapon", "Age Category", "Gender", "Event Status", "Event Type"]);
  });

  it.each([
    { group: "Weapon", option: "Sabre", url: "weapon=sabre" },
    { group: "Gender", option: "Women's", url: "gender=female" },
    { group: "Gender", option: "Mixed", url: "gender=other" },
    { group: "Event Status", option: "Completed", url: "status=ended" },
    { group: "Event Status", option: "In Progress", url: "status=active" },
    { group: "Event Type", option: "Team", url: "type=team" },
  ])("sets $url from the $option toggle", async ({ group, option, url }) => {
    await openSheet();

    toggle(group, option);
    fireEvent.click(screen.getByRole("button", { name: "Show Events" }));

    expect(replace).toHaveBeenLastCalledWith(`/tournaments/t1/events?${url}`, { scroll: false });
  });

  // The day strip and calendar own the date, so the sheet leaves it alone.
  it("keeps the search and date and clears every filter on Clear All", async () => {
    currentParams = new URLSearchParams("q=open&weapon=foil&type=team&date=2026-10-05");
    await openSheet();

    fireEvent.click(screen.getByRole("button", { name: "Clear All" }));
    fireEvent.click(screen.getByRole("button", { name: "Show Events" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments/t1/events?q=open&date=2026-10-05", {
      scroll: false,
    });
  });

  it("shows the applied filters as chips at the top of the sheet", async () => {
    currentParams = new URLSearchParams("weapon=foil&gender=female&date=2026-10-05");
    await openSheet();

    const chips = within(screen.getByRole("list", { name: "Selected filters" }));
    expect(chips.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Weapon: Foil",
      "Gender: Women's",
    ]);
  });

  it("clears a filter when its chip is removed, once Show Events applies it", async () => {
    currentParams = new URLSearchParams("weapon=foil&gender=female");
    await openSheet();

    fireEvent.click(screen.getByRole("button", { name: "Remove Weapon: Foil" }));

    expect(screen.getByRole("radio", { name: "Foil" })).not.toBeChecked();
    expect(replace).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Show Events" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments/t1/events?gender=female", { scroll: false });
  });

  it("starts from the filters already in the URL", async () => {
    currentParams = new URLSearchParams("weapon=epee");
    await openSheet();

    expect(screen.getByRole("radio", { name: "Epee" })).toBeChecked();
  });

  describe("with event days, on a page without a day strip", () => {
    it("shows a Date picker after Event Status", async () => {
      await openSheet(["2026-10-05"]);

      const labels = screen
        .getAllByText(/^(Event Status|Date|Event Type)$/)
        .map((node) => node.textContent);
      expect(labels).toEqual(["Event Status", "Date", "Event Type"]);
    });

    it("starts from the date in the URL and shows it as a chip", async () => {
      currentParams = new URLSearchParams("weapon=foil&date=2026-10-05");
      await openSheet(["2026-10-05"]);

      expect(screen.getByRole("combobox", { name: "Date" })).toHaveTextContent("Oct 5, 2026");
      const chips = within(screen.getByRole("list", { name: "Selected filters" }));
      expect(chips.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
        "Weapon: Foil",
        "Date: Oct 5",
      ]);
    });

    it("sets the picked date", async () => {
      currentParams = new URLSearchParams("date=2026-10-05");
      await openSheet(["2026-10-05"]);

      fireEvent.click(screen.getByRole("combobox", { name: "Date" }));
      fireEvent.click(screen.getByRole("button", { name: /October 9/ }));
      fireEvent.click(screen.getByRole("button", { name: "Show Events" }));

      expect(replace).toHaveBeenLastCalledWith("/tournaments/t1/events?date=2026-10-09", {
        scroll: false,
      });
    });

    it("clears the date with the other filters on Clear All", async () => {
      currentParams = new URLSearchParams("q=open&weapon=foil&date=2026-10-05");
      await openSheet(["2026-10-05"]);

      fireEvent.click(screen.getByRole("button", { name: "Clear All" }));
      fireEvent.click(screen.getByRole("button", { name: "Show Events" }));

      expect(replace).toHaveBeenLastCalledWith("/tournaments/t1/events?q=open", { scroll: false });
    });
  });
});
