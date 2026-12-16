import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { createEvent } from "@/services/tournament/tournament-setup-api";
import { newEventDraft } from "@/lib/tournament/tournament-draft-helpers";
import { ApiError } from "@/services/api-request";

import { AddEventForm } from "./add-event-form";

const mockPush = jest.fn();
const mockRefresh = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush, refresh: mockRefresh }) }));
jest.mock("../../../../../../../../services/tournament/tournament-setup-api", () => ({ createEvent: jest.fn() }));
jest.mock("../../../../../../../../lib/tournament/tournament-draft-helpers", () => {
  const actual = jest.requireActual("../../../../../../../../lib/tournament/tournament-draft-helpers");
  return { ...actual, newEventDraft: jest.fn(actual.newEventDraft) };
});
const mockCreateEvent = jest.mocked(createEvent);
const mockNewEventDraft = jest.mocked(newEventDraft);

const FILLED_EVENT = {
  name: "Y14 Foil",
  date: "2026-11-20",
  time: "09:00",
  weapon: "foil",
  genderMix: "female",
  ageCategory: "Y14",
  ratingLevel: "Open",
  qualifier: "No",
};

function startFilled() {
  const actual = jest.requireActual("../../../../../../../../lib/tournament/tournament-draft-helpers");
  mockNewEventDraft.mockReturnValueOnce({ ...actual.newEventDraft(), ...FILLED_EVENT });
}

function submit() {
  fireEvent.submit(screen.getByRole("button", { name: "Add Event" }).closest("form")!);
}

describe("AddEventForm", () => {
  beforeEach(() => jest.clearAllMocks());

  it("Autofill skips a demo event the tournament already has", async () => {
    render(<AddEventForm tournamentId="t1" takenNames={["Men's Épée"]} />);

    fireEvent.click(screen.getByRole("button", { name: "Autofill" }));

    await waitFor(() => expect(screen.getByRole("textbox", { name: "Event name" })).toHaveValue("Men's Foil"));
  });

  it("marks missing fields and sends nothing", () => {
    render(<AddEventForm tournamentId="t1" takenNames={[]} />);

    submit();

    expect(screen.getByRole("alert")).toHaveTextContent("Fill in the highlighted fields to add this event.");
    expect(mockCreateEvent).not.toHaveBeenCalled();
  });

  it("turns every control off while the page loads", () => {
    render(<AddEventForm tournamentId="t1" takenNames={[]} disabled />);

    expect(screen.getByRole("textbox", { name: "Event name" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "Foil" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add Event" })).toBeDisabled();
  });

  it("creates the event and goes back to Events", async () => {
    startFilled();
    mockCreateEvent.mockResolvedValue({ id: "e1" });
    render(<AddEventForm tournamentId="t1" takenNames={[]} />);

    submit();

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/admin/tournaments/t1/events"));
    expect(mockCreateEvent).toHaveBeenCalledWith(
      expect.objectContaining({ tournament_id: "t1", name: "Y14 Foil", weapon: "foil", age_category: "y14" }),
    );
  });

  it("shows a failed create inline and stays", async () => {
    startFilled();
    mockCreateEvent.mockRejectedValue(new ApiError("Only admins can add events.", 403));
    render(<AddEventForm tournamentId="t1" takenNames={[]} />);

    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Only admins can add events.");
    expect(mockPush).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole("button", { name: "Add Event" })).toBeEnabled());
  });
});
