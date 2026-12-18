import { act, fireEvent, render, screen } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { apiRequest } from "@/services/api-request";
import type { Competitor } from "@/features/competitor/types/competitor";

import { EventFencerList } from "./event-fencer-list";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

const BASE: Competitor = {
  id: "c-1",
  eventId: "e1",
  tournamentId: "t1",
  firstName: "Yan",
  lastName: "Wang",
  rating: "A",
  ratingYear: 26,
  team: "Boston Blade Club",
  checkedInAt: null,
  gender: "M",
  birthdate: "2004-10-31",
  division: "New England",
};

const COMPETITORS = [BASE, { ...BASE, id: "c-2", firstName: "Ada", lastName: "Lee", rating: "U", ratingYear: null }];

function renderList(editing: boolean) {
  render(
    <Toaster>
      <EventFencerList
        competitors={COMPETITORS}
        total={2}
        pageSize={25}
        query={{ tournamentId: "t1", eventId: "e1" }}
        editing={editing}
      />
    </Toaster>,
  );
}

describe("EventFencerList", () => {
  beforeEach(() => {
    sessionStorage.clear();
    refresh.mockClear();
    apiRequestMock.mockReset();
  });

  it("links each fencer to their page outside edit mode", () => {
    renderList(false);

    expect(screen.getByText("Yan Wang")).toBeInTheDocument();
    expect(screen.getByText("A26")).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /^Pin/ })).not.toBeInTheDocument();
    expect(screen.queryByTestId("ChevronRightOutlinedIcon")).not.toBeInTheDocument();
    expect(screen.queryByTestId("EditOutlinedIcon")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Delete/ })).not.toBeInTheDocument();
  });

  it("shows the pencil in edit mode and opens the fencer's edit dialog", () => {
    renderList(true);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("EditOutlinedIcon")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Delete Ada Lee" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pin/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Ada Lee/ }));

    expect(screen.getByRole("dialog", { name: "Edit Fencer Information" })).toBeInTheDocument();
    expect(screen.getByLabelText(/^First name/)).toHaveValue("Ada");
  });

  it.each([
    { name: "deletes the fencer after confirmation", result: "ok", message: "Fencer deleted", refreshes: 1 },
    { name: "shows why a delete failed", result: "a competitor who has fenced a bout cannot be deleted", message: "a competitor who has fenced a bout cannot be deleted", refreshes: 0 },
  ])("$name", async ({ result, message, refreshes }) => {
    if (result === "ok") {
      apiRequestMock.mockResolvedValue(undefined);
    } else {
      apiRequestMock.mockRejectedValue(new Error(result));
    }
    renderList(true);

    fireEvent.click(screen.getByRole("button", { name: "Delete Ada Lee" }));
    expect(screen.getByRole("dialog", { name: "Delete Fencer?" })).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    });

    expect(apiRequestMock).toHaveBeenCalledWith("/competitors/c-2", { method: "DELETE" });
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(refresh).toHaveBeenCalledTimes(refreshes);
  });
});
