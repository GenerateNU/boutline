import { act, fireEvent, render, screen } from "@testing-library/react";
import { format, startOfMonth } from "date-fns";

import { AdminFencerFilterSheet } from "./admin-fencer-filter-sheet";

const replace = jest.fn();
let currentParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/fencers",
  useSearchParams: () => currentParams,
}));
jest.mock("../../../services/api-request", () => ({ apiRequest: jest.fn() }));

async function openSheet() {
  render(<AdminFencerFilterSheet tournamentId="t1" />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Filter fencers" }));
  });
}

function show() {
  fireEvent.click(screen.getByRole("button", { name: "Show Fencers" }));
}

describe("AdminFencerFilterSheet", () => {
  beforeEach(() => {
    replace.mockClear();
    currentParams = new URLSearchParams();
  });

  it.each([
    { name: "present fencers", pick: "Present", want: "/fencers?checkedIn=true" },
    { name: "absent fencers", pick: "Absent", want: "/fencers?checkedIn=false" },
  ])("filters to $name", async ({ pick, want }) => {
    await openSheet();
    fireEvent.click(screen.getByRole("radio", { name: pick }));
    show();

    expect(replace).toHaveBeenCalledWith(want, { scroll: false });
  });

  it("filters by birth date and division", async () => {
    await openSheet();
    const birthdate = startOfMonth(new Date());
    fireEvent.click(screen.getByLabelText("Birth date"));
    fireEvent.click(document.querySelector(`[data-day="${birthdate.toLocaleDateString()}"]`)!);
    fireEvent.click(screen.getByRole("button", { name: "Choose Date" }));
    // Opening a Radix Select in jsdom is slow, so this picks through its native <select>.
    fireEvent.change(document.querySelector('select[name="division"]')!, { target: { value: "Division I-A" } });
    show();

    expect(replace).toHaveBeenCalledWith(
      `/fencers?birthdate=${format(birthdate, "yyyy-MM-dd")}&division=Division+I-A`,
      { scroll: false },
    );
  });

  it.each([
    { birthdate: "2004-10-31", want: "Birth date: 2004-10-31" },
    { birthdate: "2004-02-31", want: undefined },
  ])("restores birth date $birthdate from the URL only when it's a real day", async ({ birthdate, want }) => {
    currentParams = new URLSearchParams({ birthdate });
    await openSheet();

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    if (want) {
      expect(screen.getByText(want)).toBeInTheDocument();
    } else {
      expect(screen.queryByText(/^Birth date:/)).not.toBeInTheDocument();
    }
  });

  it("starts from the URL and Clear All drops every filter but the search", async () => {
    currentParams = new URLSearchParams("checkedIn=true&rating=A&gender=F&division=E+%26+under&q=Ada");
    await openSheet();

    expect(screen.getByRole("radio", { name: "Present" })).toBeChecked();
    expect(screen.queryByLabelText("Fencer")).not.toBeInTheDocument();
    expect(screen.getByText("Gender: Female")).toBeInTheDocument();
    expect(screen.getByText("Division: E & under")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear All" }));
    show();

    expect(replace).toHaveBeenCalledWith("/fencers?q=Ada", { scroll: false });
  });

  it("shows the search as a Fencer chip that can be removed", async () => {
    currentParams = new URLSearchParams("q=Bobby+Palazzi&rating=C");
    await openSheet();

    expect(screen.getByText("Fencer: Bobby Palazzi")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove Fencer: Bobby Palazzi" }));
    show();

    expect(replace).toHaveBeenCalledWith("/fencers?rating=C", { scroll: false });
  });
});
