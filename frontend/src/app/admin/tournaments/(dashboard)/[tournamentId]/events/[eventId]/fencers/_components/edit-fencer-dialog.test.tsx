import { act, fireEvent, render, screen } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { apiRequest } from "@/services/api-request";
import type { Competitor } from "@/types/competitor";

import { EditFencerDialog } from "./edit-fencer-dialog";

const refresh = jest.fn();
const onOpenChange = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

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
  checkedInAt: null,
  gender: "M",
  birthdate: "2004-10-31",
  division: "New England",
};

function renderDialog(competitor: Competitor | null = YAN) {
  render(
    <Toaster>
      <EditFencerDialog competitor={competitor} onOpenChange={onOpenChange} />
    </Toaster>,
  );
}

async function confirm() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Confirm edits" }));
  });
}

describe("EditFencerDialog", () => {
  beforeEach(() => {
    refresh.mockClear();
    onOpenChange.mockClear();
    apiRequestMock.mockReset();
  });

  it("is closed without a competitor", () => {
    renderDialog(null);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("prefills the fencer's details", () => {
    renderDialog();

    expect(screen.getByLabelText(/^First name/)).toHaveValue("Yan");
    expect(screen.getByLabelText(/^Last name/)).toHaveValue("Wang");
    expect(screen.getByLabelText("Club")).toHaveValue("Boston Blade Club");
    expect(screen.getByRole("radio", { name: "Absent" })).toBeChecked();
    expect(screen.getByLabelText("Rating year")).toHaveValue("2026");
  });

  it.each([
    { rating: "B", year: "2025", want: { rating: "B", ratingYear: 25 } },
    { rating: "U", year: undefined, want: { rating: "U" } },
  ])("sends rating $rating with year $year", async ({ rating, year, want }) => {
    apiRequestMock.mockResolvedValue({});
    renderDialog();
    fireEvent.change(document.querySelector('select[name="rating"]')!, { target: { value: rating } });

    if (year) {
      // The old year belongs to the old rating, so it's cleared and a new one is required.
      expect(screen.getByLabelText(/^Rating year/)).toHaveValue("");
      expect(screen.getByRole("button", { name: "Confirm edits" })).toBeDisabled();
      fireEvent.change(screen.getByLabelText(/^Rating year/), { target: { value: year } });
    } else {
      expect(screen.getByLabelText(/^Rating year/)).toBeDisabled();
    }
    await confirm();

    expect(JSON.parse(apiRequestMock.mock.calls[0][1]!.body as string)).toEqual({
      firstName: "Yan",
      lastName: "Wang",
      gender: "M",
      birthdate: "2004-10-31",
      division: "New England",
      ...want,
    });
  });

  it("patches the edits, leaving check-in alone when unchanged, then refreshes and closes", async () => {
    apiRequestMock.mockResolvedValue({});
    renderDialog();
    fireEvent.change(screen.getByLabelText("Club"), { target: { value: "Salle Pau" } });

    await confirm();

    expect(await screen.findByText("Fencer updated")).toBeInTheDocument();
    expect(apiRequestMock).toHaveBeenCalledWith("/competitors/c-1", {
      method: "PATCH",
      body: JSON.stringify({
        firstName: "Yan",
        lastName: "Wang",
        team: "Salle Pau",
        primaryClub: "Salle Pau",
        rating: "A",
        ratingYear: 26,
        gender: "M",
        birthdate: "2004-10-31",
        division: "New England",
      }),
    });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("leaves the club fields out when only the name changes", async () => {
    apiRequestMock.mockResolvedValue({});
    renderDialog();
    fireEvent.change(screen.getByLabelText(/^First name/), { target: { value: "Yanni" } });

    await confirm();

    expect(JSON.parse(apiRequestMock.mock.calls[0][1]!.body as string)).toEqual({
      firstName: "Yanni",
      lastName: "Wang",
      rating: "A",
      ratingYear: 26,
      gender: "M",
      birthdate: "2004-10-31",
      division: "New England",
    });
  });

  it("sends the edited birth date and division", async () => {
    apiRequestMock.mockResolvedValue({});
    renderDialog();
    // The calendar opens on the stored October 31, 2004.
    fireEvent.click(screen.getByLabelText(/^Birth date/));
    fireEvent.click(document.querySelector(`[data-day="${new Date(2004, 9, 9).toLocaleDateString()}"]`)!);
    fireEvent.click(screen.getByRole("button", { name: "Choose Date" }));
    // Opening a Radix Select in jsdom is slow, so this picks through its native <select>.
    fireEvent.change(document.querySelector('select[name="division"]')!, { target: { value: "E & under" } });

    await confirm();

    expect(JSON.parse(apiRequestMock.mock.calls[0][1]!.body as string)).toEqual({
      firstName: "Yan",
      lastName: "Wang",
      rating: "A",
      ratingYear: 26,
      gender: "M",
      birthdate: "2004-10-09",
      division: "E & under",
    });
  });

  it("checks the fencer in when marked present", async () => {
    apiRequestMock.mockResolvedValue({});
    renderDialog();
    fireEvent.click(screen.getByRole("radio", { name: "Present" }));

    await confirm();

    expect(JSON.parse(apiRequestMock.mock.calls[0][1]!.body as string)).toMatchObject({ checkedIn: true });
  });

  it("shows the error and stays open when the request fails", async () => {
    apiRequestMock.mockRejectedValue(new Error("rating is invalid"));
    renderDialog();

    await confirm();

    expect(await screen.findByText("rating is invalid")).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("closes from Cancel without saving", () => {
    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(apiRequestMock).not.toHaveBeenCalled();
  });
});
