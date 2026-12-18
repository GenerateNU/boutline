import { act, fireEvent, render as renderPlain, screen, waitFor, within } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { registerDemoFencers } from "@/features/demo/services/register-demo-fencers";

import { EventDraft, TournamentDraft } from "@/features/tournament/types/tournament-draft";
import { EMPTY_TOURNAMENT_DRAFT, newEventDraft } from "@/features/tournament/lib/tournament-draft-helpers";
import { NewTournamentForm } from "./new-tournament-form";

jest.mock("../../../../../features/demo/services/register-demo-fencers", () => ({ registerDemoFencers: jest.fn() }));
const mockRegisterDemoFencers = jest.mocked(registerDemoFencers);

let mockDemoToolsEnabled = true;
jest.mock("../../../../../features/demo/constants", () => ({
  ...jest.requireActual("../../../../../features/demo/constants"),
  get DEMO_TOOLS_ENABLED() {
    return mockDemoToolsEnabled;
  },
}));

function render(ui: React.ReactElement) {
  return renderPlain(<Toaster>{ui}</Toaster>);
}

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));

// Must match useTournamentDraft's key ("-v2" since 2026-12-06).
const DRAFT_KEY = "account:tournament-creation-draft-v2";

const BOSTON_LOCATION = { label: "Boston, MA", latitude: 42.3601, longitude: -71.0589, city: "Boston", state_code: "MA" };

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

const FILLED_TOURNAMENT: TournamentDraft = {
  ...EMPTY_TOURNAMENT_DRAFT,
  name: "Northeastern Open",
  location: BOSTON_LOCATION,
  venue: "Cabot Center",
  date: "2026-11-20",
  time: "08:00",
  authority: "USFA - United States Fencing Association",
};

interface ApiCall {
  method: string;
  path: string;
  body: Record<string, unknown> | undefined;
}

interface ApiReply {
  status: number;
  body?: unknown;
}

let apiCalls: ApiCall[] = [];
let created = 0;

// Stands in for the backend: creates answer with a fresh id, deletes with 204.
// A test passes `respond` to fail or hold particular requests.
function mockApi(respond: (call: ApiCall) => ApiReply | Promise<ApiReply> | undefined = () => undefined) {
  global.fetch = jest.fn(async (url: string, init: RequestInit) => {
    const call: ApiCall = {
      method: init.method ?? "GET",
      path: url,
      body: init.body ? JSON.parse(init.body as string) : undefined,
    };
    apiCalls.push(call);
    const reply = (await respond(call)) ?? {
      status: call.method === "DELETE" ? 204 : 200,
      body: { id: `id-${++created}` },
    };
    return { status: reply.status, ok: reply.status < 400, json: async () => reply.body ?? null };
  }) as unknown as typeof fetch;
}

function requests() {
  return apiCalls.map((call) => `${call.method} ${call.path}`);
}

function filledEvent(patch: Partial<EventDraft> = {}): EventDraft {
  return { ...newEventDraft(), ...FILLED_EVENT, ...patch };
}

function saveDraft(events: EventDraft[], tournament: TournamentDraft = FILLED_TOURNAMENT) {
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...tournament, events }));
}

function storedDraft(): TournamentDraft {
  return JSON.parse(sessionStorage.getItem(DRAFT_KEY)!);
}

function continueButton() {
  return screen.getByRole("button", { name: "Continue" });
}

describe("NewTournamentForm", () => {
  beforeEach(() => {
    apiCalls = [];
    created = 0;
    mockPush.mockClear();
    mockRegisterDemoFencers.mockReset();
    mockApi();
  });
  afterEach(() => {
    sessionStorage.clear();
    jest.useRealTimers();
  });

  it("restores the draft's tournament fields and lists its events", () => {
    saveDraft([filledEvent(), filledEvent({ name: "Cadet Epee" })]);
    render(<NewTournamentForm />);

    expect(screen.getByRole("textbox", { name: "Name of Tournament" })).toHaveValue("Northeastern Open");
    expect(within(screen.getByRole("list", { name: "Events" })).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Y14 Foil",
      "Cadet Epee",
    ]);
  });

  it("drops events that were added but never filled in, keeping the rest", () => {
    const halfDone = newEventDraft();
    halfDone.name = "Cadet Epee";
    saveDraft([newEventDraft(), filledEvent(), halfDone]);
    render(<NewTournamentForm />);

    expect(storedDraft().events.map((event) => event.name)).toEqual(["Y14 Foil", "Cadet Epee"]);
    expect(within(screen.getByRole("list", { name: "Events" })).getAllByRole("listitem")).toHaveLength(2);
  });

  it("adds an event to the draft and opens it on its own page, without listing it while blank", () => {
    render(<NewTournamentForm />);

    fireEvent.click(screen.getByRole("button", { name: "Add Events" }));

    const [added] = storedDraft().events;
    expect(mockPush).toHaveBeenCalledWith(`/admin/tournaments/new/event?id=${added.id}`);
    expect(within(screen.getByRole("list", { name: "Events" })).queryAllByRole("listitem")).toHaveLength(0);
  });

  it("shows an edit link and a checkbox for each event only in edit mode, keeping Add Events", () => {
    const event = filledEvent();
    saveDraft([event]);
    render(<NewTournamentForm />);
    expect(screen.queryByRole("link", { name: "Edit Y14 Foil" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit Mode" }));

    expect(screen.getByRole("link", { name: "Edit Y14 Foil" })).toHaveAttribute(
      "href",
      `/admin/tournaments/new/event?id=${event.id}`,
    );
    expect(screen.getByRole("checkbox", { name: "Select Y14 Foil" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Add Events" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Exit Edit Mode" }));
    expect(screen.queryByRole("link", { name: "Edit Y14 Foil" })).not.toBeInTheDocument();
  });

  it("won't submit while a tournament field is only spaces", () => {
    saveDraft([{ ...newEventDraft(), ...FILLED_EVENT, saved: true }], { ...FILLED_TOURNAMENT, venue: "   " });
    render(<NewTournamentForm />);

    fireEvent.submit(screen.getByRole("button", { name: "Continue" }).closest("form")!);

    expect(screen.getByRole("alert")).toHaveTextContent("Fill in the highlighted fields");
    expect(screen.getByRole("textbox", { name: "Venue" })).toHaveValue("   ");
  });

  it("picks a location through the field and sends it as the request's nested location", async () => {
    jest.useFakeTimers();
    mockApi((call) =>
      call.path.startsWith("/api/v1/locations")
        ? {
            status: 200,
            body: {
              data: [
                {
                  id: "42.360100,-71.058900",
                  label: "Boston, MA, United States of America",
                  locality: "Boston",
                  state_code: "MA",
                  state: "Massachusetts",
                  country_code: "us",
                  latitude: 42.3601,
                  longitude: -71.0589,
                  result_type: "city",
                },
              ],
              limit: 6,
            },
          }
        : undefined,
    );
    saveDraft([filledEvent()], { ...FILLED_TOURNAMENT, location: null });
    render(<NewTournamentForm />);

    fireEvent.change(screen.getByRole("searchbox", { name: "Location" }), {
      target: { value: "Boston" },
    });
    await act(async () => jest.advanceTimersByTime(400));
    fireEvent.click(screen.getByText("Boston, MA, United States of America"));
    jest.useRealTimers();
    fireEvent.click(continueButton());

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/admin/tournaments/id-1"));
    expect(apiCalls.find((call) => call.path === "/api/v1/tournaments")?.body).toMatchObject({
      location: { latitude: 42.3601, longitude: -71.0589, city: "Boston", state_code: "MA" },
    });
  });

  it.each([
    { case: "an unsent event", event: { eventId: undefined }, status: 204, removed: true, sent: [] },
    { case: "a sent event once the server deletes it", event: { eventId: "e1", saved: true }, status: 204, removed: true, sent: ["DELETE /api/v1/events/e1"] },
    { case: "nothing when the server fails", event: { eventId: "e1", saved: true }, status: 500, removed: false, sent: ["DELETE /api/v1/events/e1"] },
  ])("removing a selected event removes $case", async ({ event: patch, status, removed, sent }) => {
    mockApi(() => ({ status, body: status < 400 ? null : { detail: "Server exploded" } }));
    saveDraft([filledEvent(patch)], { ...FILLED_TOURNAMENT, tournamentId: "t1", saved: true });
    render(<NewTournamentForm />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Mode" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Y14 Foil" }));
    const bar = screen.getByRole("region", { name: "Selection" });
    expect(bar).toHaveTextContent("1 selected");
    fireEvent.click(within(bar).getByRole("button", { name: "Remove" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, I want to delete event" }));

    if (removed) {
      await waitFor(() => expect(storedDraft().events).toEqual([]));
    } else {
      expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't remove this event");
      expect(storedDraft().events).toHaveLength(1);
    }
    expect(requests()).toEqual(sent);
    expect(screen.queryByRole("region", { name: "Selection" })).not.toBeInTheDocument();
  });

  it("leaves edit mode once every event is removed", async () => {
    saveDraft([filledEvent()]);
    render(<NewTournamentForm />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Mode" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Y14 Foil" }));
    fireEvent.click(within(screen.getByRole("region", { name: "Selection" })).getByRole("button", { name: "Remove" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, I want to delete event" }));

    await waitFor(() => expect(storedDraft().events).toEqual([]));
    expect(screen.getByRole("button", { name: "Edit Mode" })).toBeDisabled();
  });

  it("asks before removing 2 selected events, and changing your mind keeps them", () => {
    mockApi(() => ({ status: 204, body: null }));
    saveDraft([filledEvent(), filledEvent({ name: "Y12 Epee" })]);
    render(<NewTournamentForm />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Mode" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Y14 Foil" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Y12 Epee" }));
    fireEvent.click(within(screen.getByRole("region", { name: "Selection" })).getByRole("button", { name: "Remove" }));

    expect(screen.getByRole("dialog", { name: "Are you sure you would like to delete events Y14 Foil, Y12 Epee?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "No, I changed my mind" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(storedDraft().events).toHaveLength(2);
    expect(requests()).toEqual([]);
    expect(screen.getByRole("region", { name: "Selection" })).toHaveTextContent("2 selected");
  });

  it("hides the selection bar once the selection is cleared or edit mode ends", () => {
    saveDraft([filledEvent()]);
    render(<NewTournamentForm />);
    fireEvent.click(screen.getByRole("button", { name: "Edit Mode" }));
    expect(screen.queryByRole("region", { name: "Selection" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "Select Y14 Foil" }));
    fireEvent.click(within(screen.getByRole("region", { name: "Selection" })).getByRole("button", { name: "Clear" }));
    expect(screen.queryByRole("region", { name: "Selection" })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select Y14 Foil" })).not.toBeChecked();

    fireEvent.click(screen.getByRole("checkbox", { name: "Select Y14 Foil" }));
    fireEvent.click(screen.getByRole("button", { name: "Exit Edit Mode" }));
    expect(screen.queryByRole("region", { name: "Selection" })).not.toBeInTheDocument();
  });

  it.each([
    {
      case: "a tournament field is only spaces",
      tournament: { ...FILLED_TOURNAMENT, venue: "   " },
      events: [filledEvent()],
      alert: "Fill in the highlighted fields to create the tournament.",
    },
    {
      case: "there are no events",
      tournament: FILLED_TOURNAMENT,
      events: [],
      alert: "Add at least one event before creating the tournament.",
    },
    {
      case: "an event is unfinished",
      tournament: FILLED_TOURNAMENT,
      events: [filledEvent({ name: "", weapon: "" })],
      alert: "Finish Event 1 before creating the tournament.",
    },
  ])("won't create the tournament when $case", ({ tournament, events, alert }) => {
    saveDraft(events, tournament);
    render(<NewTournamentForm />);

    fireEvent.submit(continueButton().closest("form")!);

    expect(screen.getByRole("alert")).toHaveTextContent(alert);
    expect(apiCalls).toHaveLength(0);
  });

  it("creates the tournament and its events on Continue, then opens it and clears the draft once it's gone", async () => {
    saveDraft([filledEvent()]);
    const { unmount } = render(<NewTournamentForm />);

    fireEvent.click(continueButton());

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/admin/tournaments/id-1"));
    expect(requests()).toEqual(["POST /api/v1/tournaments", "POST /api/v1/events"]);
    expect(apiCalls[0].body).toMatchObject({ visibility: "private" });
    expect(apiCalls[1].body).toMatchObject({ tournament_id: "id-1", weapon: "foil", gender: "female" });
    // Still filled in while the dashboard loads, so nothing flashes blank.
    expect(screen.getByRole("textbox", { name: "Name of Tournament" })).toHaveValue("Northeastern Open");

    unmount();
    expect(storedDraft()).toMatchObject({ name: "", events: [] });
  });

  it("registers demo fencers after creating when the draft asks for them", async () => {
    mockRegisterDemoFencers.mockResolvedValue({ registered: 48, failed: 0, checkedIn: 40, checkInFailed: false });
    saveDraft([filledEvent()], { ...FILLED_TOURNAMENT, demoFencers: true });
    render(<NewTournamentForm />);

    fireEvent.click(continueButton());

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/admin/tournaments/id-1"));
    expect(mockRegisterDemoFencers).toHaveBeenCalledWith("id-1");
    expect(screen.getByText("Added 48 demo fencers, 40 checked in.")).toBeInTheDocument();
  });

  it("still opens the tournament when registering demo fencers fails", async () => {
    mockRegisterDemoFencers.mockRejectedValue(new Error("boom"));
    saveDraft([filledEvent()], { ...FILLED_TOURNAMENT, demoFencers: true });
    render(<NewTournamentForm />);

    fireEvent.click(continueButton());

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/admin/tournaments/id-1"));
    expect(screen.getByText("Couldn't add the demo fencers: boom. Import the demo CSV in Add Fencers.")).toBeInTheDocument();
  });

  it("doesn't register demo fencers when the draft didn't ask for them", async () => {
    saveDraft([filledEvent()]);
    render(<NewTournamentForm />);

    fireEvent.click(continueButton());

    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    expect(mockRegisterDemoFencers).not.toHaveBeenCalled();
  });

  it("doesn't register demo fencers when demo tools are off, even if the draft asks", async () => {
    mockDemoToolsEnabled = false;
    saveDraft([filledEvent()], { ...FILLED_TOURNAMENT, demoFencers: true });
    render(<NewTournamentForm />);

    fireEvent.click(continueButton());

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/admin/tournaments/id-1"));
    expect(mockRegisterDemoFencers).not.toHaveBeenCalled();
    mockDemoToolsEnabled = true;
  });

  it("keeps the draft when the form unmounts without creating the tournament", () => {
    saveDraft([filledEvent()]);
    const { unmount } = render(<NewTournamentForm />);

    unmount();

    expect(storedDraft()).toMatchObject({ name: "Northeastern Open" });
  });

  it("stays on the form when an event fails, names it, and retries only what failed", async () => {
    let failEvents = true;
    mockApi((call) =>
      failEvents && call.path.endsWith("/events") ? { status: 500, body: { detail: "Server exploded" } } : undefined,
    );
    saveDraft([filledEvent()]);
    render(<NewTournamentForm />);

    fireEvent.click(continueButton());

    expect(await screen.findByText("Couldn't save Y14 Foil. Fix the errors under each event and try again.")).toBeInTheDocument();
    expect(screen.getByText(/Server exploded/)).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
    expect(storedDraft().tournamentId).toBe("id-1");

    failEvents = false;
    apiCalls = [];
    fireEvent.click(continueButton());

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/admin/tournaments/id-1"));
    expect(requests()).toEqual(["POST /api/v1/events"]);
  });

  it("names the tournament's own error when it fails to save", async () => {
    mockApi((call) => (call.path.endsWith("/tournaments") ? { status: 500, body: { detail: "Server exploded" } } : undefined));
    saveDraft([filledEvent()]);
    render(<NewTournamentForm />);

    fireEvent.click(continueButton());

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't save the tournament details: Server exploded");
    expect(requests()).toEqual(["POST /api/v1/tournaments"]);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("sends the visibility the admin picks, starting from private", async () => {
    saveDraft([filledEvent()]);
    render(<NewTournamentForm />);

    expect(screen.getByRole("radio", { name: "Private" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Public" }));
    fireEvent.click(continueButton());

    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    expect(apiCalls[0].body).toMatchObject({ visibility: "public" });
  });

  it("treats a draft saved before visibility existed as private", async () => {
    sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ ...FILLED_TOURNAMENT, visibility: undefined, events: [filledEvent()] }),
    );
    render(<NewTournamentForm />);

    expect(screen.getByRole("radio", { name: "Private" })).toBeChecked();
    fireEvent.click(continueButton());

    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    expect(apiCalls[0].body).toMatchObject({ visibility: "private" });
  });

  it("sends a tournament saved by an earlier Continue again once it's edited", async () => {
    saveDraft([filledEvent({ eventId: "e1", saved: true })], { ...FILLED_TOURNAMENT, tournamentId: "t1", saved: true });
    render(<NewTournamentForm />);

    fireEvent.change(screen.getByRole("textbox", { name: "Venue" }), { target: { value: "Matthews Arena" } });
    fireEvent.click(continueButton());

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/admin/tournaments/t1"));
    expect(requests()).toEqual(["PATCH /api/v1/tournaments/t1"]);
  });

  it("disables the form while it saves", async () => {
    let release = () => {};
    mockApi(() => new Promise<ApiReply>((resolve) => (release = () => resolve({ status: 200, body: { id: "t1" } }))));
    saveDraft([filledEvent()]);
    render(<NewTournamentForm />);

    fireEvent.click(continueButton());

    await waitFor(() => expect(continueButton()).toBeDisabled());
    expect(screen.getByRole("button", { name: "Discard Tournament" })).toBeDisabled();
    release();
  });

  it("keeps the draft when Discard Tournament is cancelled", () => {
    saveDraft([filledEvent()]);
    render(<NewTournamentForm />);

    fireEvent.click(screen.getByRole("button", { name: "Discard Tournament" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(storedDraft().events).toHaveLength(1);
  });

  it("discards the whole draft, events included, after confirming", () => {
    saveDraft([filledEvent()]);
    render(<NewTournamentForm />);

    fireEvent.click(screen.getByRole("button", { name: "Discard Tournament" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(screen.getByRole("textbox", { name: "Name of Tournament" })).toHaveValue("");
    expect(within(screen.getByRole("list", { name: "Events" })).queryAllByRole("listitem")).toHaveLength(0);
    expect(storedDraft()).toMatchObject({ name: "", events: [] });
  });

  it("drops the location search text after confirming Discard Tournament", () => {
    saveDraft([filledEvent()]);
    render(<NewTournamentForm />);

    fireEvent.change(screen.getByRole("searchbox", { name: "Location" }), { target: { value: "Boston" } });
    fireEvent.click(screen.getByRole("button", { name: "Discard Tournament" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(screen.getByRole("searchbox", { name: "Location" })).toHaveValue("");
  });
});
