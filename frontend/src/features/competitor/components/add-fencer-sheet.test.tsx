import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { format, startOfMonth } from "date-fns";

import type { EventOption } from "@/features/competitor/lib/fencer-draft";
import { Toaster } from "@/components/primitives/toast";
import { apiRequest } from "@/services/api-request";

import { AddFencerSheet } from "./add-fencer-sheet";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../services/api-request", () => ({ apiRequest: jest.fn() }));

// jsdom's Blob lacks text(), which every browser has.
Blob.prototype.text ??= function (this: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(this);
  });
};

const apiRequestMock = jest.mocked(apiRequest);
const FIXED = { id: "e1", name: "Y14 Foil" };
const EVENTS = [FIXED, { id: "e2", name: "Div II Epee" }];
// The 1st of this month: the calendar opens on it with no value, and it's never in the future.
const BIRTHDATE = startOfMonth(new Date());

// Opening a Radix Select in jsdom is slow, so this picks through its native <select>.
async function choose(name: string, value: string) {
  const option = await waitFor(() => {
    const found = document.querySelector(`select[name="${name}"] option[value="${value}"]`);
    expect(found).not.toBeNull();
    return found!;
  });
  fireEvent.change(option.parentElement!, { target: { value } });
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
}

async function fillRequired() {
  type("First name", "  Yan ");
  type("Last name", "Wang");
  await choose("gender", "F");
  fireEvent.click(screen.getByLabelText(/^Birth date/));
  fireEvent.click(document.querySelector(`[data-day="${BIRTHDATE.toLocaleDateString()}"]`)!);
  fireEvent.click(screen.getByRole("button", { name: "Choose Date" }));
  await choose("division", "Division I-A");
}

async function openSheet(fixedEvent: EventOption | null = FIXED) {
  render(
    <Toaster>
      <AddFencerSheet tournamentId="t1" events={EVENTS} fixedEvent={fixedEvent ?? undefined} />
    </Toaster>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Add Fencers" }));
  await screen.findByRole("dialog");
}

describe("AddFencerSheet", () => {
  beforeEach(() => {
    refresh.mockClear();
    apiRequestMock.mockReset();
  });

  it("keeps Add Fencer disabled until every required field is filled", async () => {
    await openSheet();
    const add = screen.getByRole("button", { name: "Add Fencer" });
    expect(add).toBeDisabled();

    await fillRequired();

    expect(add).toBeEnabled();
  });

  it("posts the fencer, then refreshes and closes", async () => {
    apiRequestMock.mockResolvedValue({});
    await openSheet();
    await fillRequired();
    type("Club", "Boston Blade Club");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Add Fencer" }));
    });

    expect(await screen.findByText("Fencer added")).toBeInTheDocument();
    expect(apiRequestMock).toHaveBeenCalledWith("/competitors", {
      method: "POST",
      body: JSON.stringify({
        eventId: "e1",
        firstName: "Yan",
        lastName: "Wang",
        team: "Boston Blade Club",
        primaryClub: "Boston Blade Club",
        gender: "F",
        birthdate: format(BIRTHDATE, "yyyy-MM-dd"),
        division: "Division I-A",
        rating: "U",
      }),
    });
    expect(refresh).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("requires the year a rating was earned and sends it as two digits", async () => {
    apiRequestMock.mockResolvedValue({});
    await openSheet();
    await fillRequired();
    expect(screen.getByLabelText(/^Rating year/)).toBeDisabled();

    await choose("rating", "C");
    const add = screen.getByRole("button", { name: "Add Fencer" });
    expect(add).toBeDisabled();
    type("Rating year", "2024");
    expect(add).toBeEnabled();

    await act(async () => {
      fireEvent.click(add);
    });

    expect(JSON.parse(apiRequestMock.mock.calls[0][1]!.body as string)).toMatchObject({ rating: "C", ratingYear: 24 });
  });

  it("shows the error and does not refresh when the request fails", async () => {
    apiRequestMock.mockRejectedValue(new Error("division is invalid"));
    await openSheet();
    await fillRequired();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Add Fencer" }));
    });

    expect(await screen.findByText("division is invalid")).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });

  it.each([
    { name: "a fixed event", fixedEvent: FIXED, picks: false, eventId: "e1" },
    { name: "a picked event", fixedEvent: null, picks: true, eventId: "e2" },
  ])("posts to the right event with $name", async ({ fixedEvent, picks, eventId }) => {
    apiRequestMock.mockResolvedValue({});
    await openSheet(fixedEvent);
    await fillRequired();
    if (!picks) {
      expect(document.querySelector('select[name="event"]')).toBeNull();
    }
    if (picks) {
      expect(screen.getByRole("button", { name: "Add Fencer" })).toBeDisabled();
      await choose("event", eventId);
    }

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Add Fencer" }));
    });

    expect(JSON.parse(apiRequestMock.mock.calls[0][1]!.body as string)).toMatchObject({ eventId });
  });

  it("opens the review with a summary after a CSV upload", async () => {
    apiRequestMock.mockResolvedValue({ data: [], total: 0 });
    await openSheet();

    fireEvent.change(document.querySelector("input[type=file]")!, {
      target: {
        files: [
          new File(["First Name,Last Name,Member #\nMaria,Alvarez,1\n"], "fencers.csv", { type: "text/csv" }),
        ],
      },
    });

    expect(await screen.findByText(/1 fencer .* 1 event .* 0 rows skipped/)).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Review Fencers" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("dialog", { name: "Add Fencers" })).toBeInTheDocument();
  });

  it("autofills 24 demo fencers into the review", async () => {
    apiRequestMock.mockResolvedValue({ data: [], total: 0 });
    await openSheet();

    fireEvent.click(screen.getByRole("button", { name: "Autofill" }));

    expect(await screen.findByRole("button", { name: "Add 24 fencers" })).toBeInTheDocument();
    const dialog = screen.getByRole("dialog", { name: "Review Fencers" });
    expect(within(dialog).getAllByRole("group")).toHaveLength(24);
  });

  it("marks a non-CSV upload as an invalid file", async () => {
    await openSheet();

    fireEvent.change(document.querySelector("input[type=file]")!, {
      target: { files: [new File(["x"], "fencers.pdf", { type: "application/pdf" })] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid file");
    expect(apiRequestMock).not.toHaveBeenCalled();
  });
});
