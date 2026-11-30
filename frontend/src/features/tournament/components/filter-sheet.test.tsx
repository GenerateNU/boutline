import { act, fireEvent, render, screen } from "@testing-library/react";

import { FilterSheet } from "@/features/tournament/components/filter-sheet";
import { apiRequest } from "@/services/api-request";

const replace = jest.fn();
let currentParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/tournaments",
  useSearchParams: () => currentParams,
}));
jest.mock("../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

function respond() {
  return {
    data: [
      { name: "Boston Blade Club", competitorCount: 3 },
      { name: "Salle Nord", competitorCount: 1 },
    ],
  };
}

function typeInto(name: string, value: string) {
  const box = screen.getByRole("searchbox", { name });
  fireEvent.focus(box);
  fireEvent.change(box, { target: { value } });
}

function pressEnter(name: string) {
  fireEvent.keyDown(screen.getByRole("searchbox", { name }), { key: "Enter" });
}

async function openSheet() {
  render(<FilterSheet />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Filter tournaments" }));
  });
}

describe("FilterSheet", () => {
  beforeEach(() => {
    replace.mockClear();
    apiRequestMock.mockReset();
    apiRequestMock.mockImplementation(async () => respond() as never);
    currentParams = new URLSearchParams();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows a spinner for clubs while the search loads", async () => {
    jest.useFakeTimers();
    apiRequestMock.mockReturnValue(new Promise(() => {}));
    await openSheet();

    typeInto("Club", "sal");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  it("sets club param on submit", async () => {
    jest.useFakeTimers();
    await openSheet();

    typeInto("Club", "sal");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    fireEvent.click(screen.getByRole("button", { name: "Salle Nord" }));
    fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments?club=Salle+Nord", {
      scroll: false,
    });
  });

  it("shows picked filters as tags that can be removed", async () => {
    currentParams = new URLSearchParams("club=Tokyo+Fencing+Club");
    await openSheet();

    expect(screen.getByText("Tokyo Fencing Club")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove Tokyo Fencing Club" }));
    expect(screen.queryByText("Tokyo Fencing Club")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments", { scroll: false });
  });

  it("clears club on Clear All", async () => {
    currentParams = new URLSearchParams("club=Salle+Nord&query=open");
    await openSheet();

    fireEvent.click(screen.getByRole("button", { name: "Clear All" }));
    fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments?query=open", { scroll: false });
  });

  it("cancels a pending club search on Clear All", async () => {
    jest.useFakeTimers();
    await openSheet();

    typeInto("Club", "Sal");
    apiRequestMock.mockClear();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Clear All" }));
      jest.advanceTimersByTime(300);
    });

    expect(apiRequestMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Salle Nord" })).not.toBeInTheDocument();
  });

  it("commits typed Club text on Enter, applies it, and leaves the sheet open", async () => {
    await openSheet();

    typeInto("Club", "Unlisted Fencing Club");
    pressEnter("Club");

    expect(screen.getByText("Unlisted Fencing Club")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Club" })).toHaveValue("");
    expect(screen.getByText("Filter")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments?club=Unlisted+Fencing+Club", {
      scroll: false,
    });
  });

  it("applies pending Club text on Show Tournaments without pressing Enter", async () => {
    await openSheet();

    typeInto("Club", "Pending Club");
    fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments?club=Pending+Club", { scroll: false });
  });
});
