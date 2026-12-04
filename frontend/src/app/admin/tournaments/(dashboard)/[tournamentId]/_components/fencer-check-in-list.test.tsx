import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { apiRequest } from "@/services/api-request";
import type { Competitor } from "@/types/competitor";

import { FencerCheckInList } from "./fencer-check-in-list";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

const YAN: Competitor = {
  id: "c-1",
  eventId: "e1",
  tournamentId: "t1",
  firstName: "Yan",
  lastName: "Wang",
  rating: "A",
  ratingYear: 26,
  team: "Boston Blade Club",
  checkedInAt: "2026-11-14T10:00:00Z",
  gender: "M",
  birthdate: "2004-10-31",
  division: "New England",
};
const ADA: Competitor = {
  ...YAN,
  id: "c-2",
  firstName: "Ada",
  lastName: "Lee",
  rating: "U",
  ratingYear: null,
  team: "",
  checkedInAt: null,
};

function renderList(editing: boolean) {
  render(
    <Toaster>
      <FencerCheckInList
        competitors={[YAN, ADA]}
        total={2}
        checkedInTotal={1}
        pageSize={25}
        query={{ tournamentId: "t1" }}
        editing={editing}
      />
    </Toaster>,
  );
}

function selectBoth() {
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Yan Wang" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Ada Lee" }));
}

describe("FencerCheckInList", () => {
  beforeEach(() => {
    refresh.mockClear();
    apiRequestMock.mockReset();
  });

  it("shows the checked-in count", () => {
    renderList(false);

    expect(screen.getByText("1/2 checked in")).toBeInTheDocument();
  });

  it.each([
    { name: "Yan Wang", rating: "A26", club: "Boston Blade Club", status: "Present" },
    { name: "Ada Lee", rating: "U", club: "No club", status: "Absent" },
  ])("shows $name's rating, club and $status badge", ({ name, rating, club, status }) => {
    renderList(false);

    const row = screen.getByText(name).closest("li") as HTMLElement;
    expect(within(row).getByText(rating)).toBeInTheDocument();
    expect(within(row).getByText(club)).toBeInTheDocument();
    expect(within(row).getByText(status)).toBeInTheDocument();
  });

  it("links each row to the public fencer page outside edit mode", () => {
    renderList(false);

    expect(screen.getByRole("link", { name: /Yan Wang/ })).toHaveAttribute(
      "href",
      "/tournaments/t1/events/e1/fencers/c-1",
    );
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("swaps links for checkboxes in edit mode", () => {
    renderList(true);

    expect(screen.getByRole("checkbox", { name: "Select Yan Wang" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows the selection bar once a row is selected", () => {
    renderList(true);
    expect(screen.queryByRole("region", { name: "Selection" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "Select Yan Wang" }));

    expect(screen.getByRole("region", { name: "Selection" })).toHaveTextContent("1 selected");
  });

  it.each([
    { action: "Present", checkedIn: true },
    { action: "Absent", checkedIn: false },
  ])("marks every selected fencer $action and confirms it", async ({ action, checkedIn }) => {
    apiRequestMock.mockResolvedValue({});
    renderList(true);
    selectBoth();

    fireEvent.click(screen.getByRole("button", { name: action }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(apiRequestMock.mock.calls.map(([path, init]) => [path, init?.method, init?.body])).toEqual([
      ["/competitors/c-1", "PATCH", JSON.stringify({ checkedIn })],
      ["/competitors/c-2", "PATCH", JSON.stringify({ checkedIn })],
    ]);
    expect(screen.queryByRole("region", { name: "Selection" })).not.toBeInTheDocument();
    expect(await screen.findByText(`Marked ${action.toLowerCase()} 2 fencers.`)).toBeInTheDocument();
  });

  it("asks before removing, then names the fencer whose removal failed", async () => {
    apiRequestMock.mockRejectedValue(new Error("Fencer has already fenced a bout"));
    renderList(true);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Yan Wang" }));

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(screen.getByText("Delete Fencer?")).toBeInTheDocument();
    expect(apiRequestMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(await screen.findByText("Couldn't update Yan Wang: Fencer has already fenced a bout")).toBeInTheDocument();
    expect(apiRequestMock).toHaveBeenCalledWith("/competitors/c-1", { method: "DELETE" });
  });

  it("titles the confirmation with the number of fencers", () => {
    renderList(true);
    selectBoth();

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(screen.getByText("Delete 2 Fencers?")).toBeInTheDocument();
  });
});
