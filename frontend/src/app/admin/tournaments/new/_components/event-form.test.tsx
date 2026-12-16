import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { deleteDraftEvent } from "@/services/tournament/tournament-setup-api";
import { EventDraft } from "@/types/tournament-draft";
import { EMPTY_TOURNAMENT_DRAFT, newEventDraft } from "@/lib/tournament/tournament-draft-helpers";
import { EventForm } from "./event-form";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("../../../../../services/tournament/tournament-setup-api", () => ({ deleteDraftEvent: jest.fn() }));
const mockDeleteEvent = jest.mocked(deleteDraftEvent);

const DRAFT_KEY = "account:tournament-creation-draft-v2";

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

function saveDraft(event: EventDraft) {
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...EMPTY_TOURNAMENT_DRAFT, events: [event] }));
}

function storedEvents(): EventDraft[] {
  return JSON.parse(sessionStorage.getItem(DRAFT_KEY)!).events;
}

describe("EventForm", () => {
  beforeEach(() => mockPush.mockClear());
  afterEach(() => sessionStorage.clear());

  it("edits the draft's event in place, chips included", () => {
    const event = newEventDraft();
    saveDraft(event);
    render(<EventForm eventId={event.id} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Event name" }), { target: { value: "Cadet Epee" } });
    fireEvent.click(screen.getByRole("radio", { name: "Epee" }));
    fireEvent.click(screen.getByRole("radio", { name: "Men's" }));

    expect(storedEvents()[0]).toMatchObject({ name: "Cadet Epee", weapon: "epee", genderMix: "male" });
  });

  it("Autofill fills a demo event name the draft doesn't already have", async () => {
    const other = { ...newEventDraft(), ...FILLED_EVENT, name: "Men's Épée" };
    const event = newEventDraft();
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...EMPTY_TOURNAMENT_DRAFT, events: [other, event] }));
    render(<EventForm eventId={event.id} />);

    fireEvent.click(screen.getByRole("button", { name: "Autofill" }));

    await waitFor(() => expect(storedEvents()[1].name).toBe("Men's Foil"));
  });

  it.each([
    { case: "an unfinished event stays and marks why", event: { name: "Y14 Foil" }, goesBack: false },
    { case: "a finished event goes back to the tournament", event: FILLED_EVENT, goesBack: true },
  ])("on Continue, $case", ({ event: fields, goesBack }) => {
    const event = { ...newEventDraft(), ...fields };
    saveDraft(event);
    render(<EventForm eventId={event.id} />);

    fireEvent.submit(screen.getByRole("button", { name: "Continue" }).closest("form")!);

    if (goesBack) {
      expect(mockPush).toHaveBeenCalledWith("/admin/tournaments/new");
    } else {
      expect(mockPush).not.toHaveBeenCalled();
      expect(screen.getByRole("alert")).toHaveTextContent("Fill in the highlighted fields to add this event.");
      expect(screen.getByRole("radiogroup", { name: "Weapon" })).toHaveAttribute("aria-invalid", "true");
    }
  });

  it("on Back, leaves an unfinished event in the draft", () => {
    const event = { ...newEventDraft(), name: "Y14 Foil" };
    saveDraft(event);
    render(<EventForm eventId={event.id} />);

    expect(fireEvent.click(screen.getByRole("link", { name: "Back" }))).toBe(true);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(storedEvents()).toEqual([event]);
  });

  it("shows the header even when the event isn't in the draft", () => {
    render(<EventForm eventId="missing" />);

    expect(screen.getByRole("heading", { name: "Create Event" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back" })).toHaveAttribute("href", "/admin/tournaments/new");
  });

  it.each([
    { case: "an unsent event", eventId: undefined },
    { case: "an event already sent to the server", eventId: "e-1" },
  ])("discards $case after confirming and goes back", async ({ eventId }) => {
    mockDeleteEvent.mockResolvedValue(undefined);
    const event = { ...newEventDraft(), name: "Y14 Foil", eventId };
    saveDraft(event);
    render(<EventForm eventId={event.id} />);

    fireEvent.click(screen.getByRole("button", { name: "Discard Event" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/admin/tournaments/new"));
    expect(storedEvents()).toEqual([]);
  });

  it("keeps a sent event and says why when the server delete fails", async () => {
    mockDeleteEvent.mockRejectedValue(new Error("Network down"));
    const event = { ...newEventDraft(), name: "Y14 Foil", eventId: "e-1" };
    saveDraft(event);
    render(<EventForm eventId={event.id} />);

    fireEvent.click(screen.getByRole("button", { name: "Discard Event" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't discard this event: Network down");
    expect(mockPush).not.toHaveBeenCalled();
    expect(storedEvents()).toEqual([expect.objectContaining({ id: event.id, name: "Y14 Foil" })]);
  });

  it("says so when the event isn't in the draft", () => {
    saveDraft(newEventDraft());
    render(<EventForm eventId="missing" />);

    expect(screen.getByText(/isn't in the tournament draft any more/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to the tournament" })).toHaveAttribute("href", "/admin/tournaments/new");
  });
});
