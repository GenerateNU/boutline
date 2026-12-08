import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { FencerList } from "@/features/competitor/components/fencer-list";
import { TournamentEvent } from "@/features/event/types/event";
import { installFakeIntersectionObserver } from "@/lib/hooks/fixtures/fake-intersection-observer";
import { apiRequest } from "@/services/api-request";
import { Competitor } from "@/types/competitor";

jest.mock("../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

function competitor(id: string, eventId: string, firstName: string, lastName = "Wang"): Competitor {
  return {
    id,
    eventId,
    tournamentId: "t1",
    firstName,
    lastName,
    rating: "A",
    ratingYear: 26,
    team: "NYAC Fencing",
    checkedInAt: null,
    gender: "M",
    birthdate: "2008-03-14",
    division: "Metro NYC",
  };
}

function event(id: string, name: string, status: TournamentEvent["status"], startTime: string): TournamentEvent {
  return {
    id,
    tournament_id: "t1",
    format: "pool_then_direct_elimination",
    name,
    type: "individual",
    weapon: null,
    gender: null,
    age_category: null,
    rating_limit: null,
    qualifier: false,
    status,
    start_time: startTime,
    started_at: null,
    completed_at: null,
    created_at: startTime,
    updated_at: startTime,
    pool_count: 0,
  };
}

const YAN_SABRE = competitor("yan-sabre", "sabre", "Yan");
const YANG_FOIL = competitor("yang-foil", "foil", "Yang");
const EVENTS = [
  event("epee", "Cadet Men's Épée", "ended", "2026-12-05T09:00:00Z"),
  event("sabre", "Cadet Men's Sabre", "active", "2026-12-06T13:30:00Z"),
  event("foil", "Cadet Men's Foil", "upcoming", "2026-12-06T08:00:00Z"),
];

// The events Yan is entered in, as GET /competitors/{id}/events orders them.
function mockApi(path: string) {
  return Promise.resolve(path === "/competitors/yan-sabre/events" ? { data: [EVENTS[0], EVENTS[1]] } : { data: [] });
}

function renderList() {
  render(
    <FencerList
      competitors={[YAN_SABRE, YANG_FOIL]}
      source={{ tournamentId: "t1" }}
      total={2}
      pageSize={20}
    />,
  );
}

function renderEventList() {
  render(
    <FencerList
      competitors={[YAN_SABRE]}
      source={{ tournamentId: "t1", eventId: "sabre" }}
      total={1}
      pageSize={20}
      eventName="Cadet Men's Sabre"
    />,
  );
}

// Yan's bouts in fencing order, as the backend sends them from his side.
function mockBouts(bouts: object[]) {
  apiRequestMock.mockImplementation((path: string) =>
    Promise.resolve(path.endsWith("/bouts") ? { data: bouts } : { location: "12" }),
  );
}

describe("FencerList", () => {
  beforeAll(installFakeIntersectionObserver);

  beforeEach(() => {
    apiRequestMock.mockReset();
  });

  it("opens a dialog with the tapped fencer's events instead of linking away", async () => {
    apiRequestMock.mockImplementation(mockApi);
    renderList();

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^yan wang/i }));

    const dialog = await screen.findByRole("dialog", { name: "Yan Wang" });
    expect(within(dialog).getByText(/NYAC Fencing/)).toBeInTheDocument();
    const rows = await within(dialog).findAllByRole("link");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Dec 5 · 9:00 AMCadet Men's ÉpéeCompleted",
      "Dec 6 · 1:30 PMCadet Men's SabreIn Progress",
    ]);
    expect(rows[1]).toHaveAttribute("href", "/tournaments/t1/events/sabre/pooling?fencer=Yan%20Wang");
  });

  it.each([
    { name: "events", renderTab: renderList, status: "Loading events" },
    { name: "next bout", renderTab: renderEventList, status: "Loading bout" },
  ])("shows a skeleton while the fencer's $name load", async ({ renderTab, status }) => {
    apiRequestMock.mockReturnValue(new Promise(() => {}));
    renderTab();

    fireEvent.click(screen.getByRole("button", { name: /^yan wang/i }));

    const dialog = await screen.findByRole("dialog", { name: "Yan Wang" });
    expect(within(dialog).getByRole("status")).toHaveTextContent(status);
    expect(within(dialog).queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows the error when the fencer's events can't load", async () => {
    apiRequestMock.mockRejectedValue(new Error("Network down"));
    renderList();

    fireEvent.click(screen.getByRole("button", { name: /^yan wang/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Network down");
  });

  it.each([
    {
      name: "the active bout before an upcoming one",
      bouts: [
        { id: "b1", status: "ended", pool_id: "p3", pool_number: 3, round_size: null },
        { id: "b2", status: "upcoming", pool_id: "p3", pool_number: 3, round_size: null },
        { id: "b3", status: "active", pool_id: "p3", pool_number: 3, round_size: null },
      ],
      tiles: ["Pool3", "Strip12"],
      badge: "In Progress",
      href: "/tournaments/t1/events/sabre/pooling/p3?bout=b3",
    },
    {
      name: "the first upcoming tableau bout",
      bouts: [
        { id: "b1", status: "ended", pool_id: "p3", pool_number: 3, round_size: null },
        { id: "b4", status: "upcoming", pool_id: null, pool_number: null, round_size: 8 },
      ],
      tiles: ["RoundTable of 8", "Strip12"],
      badge: "Upcoming",
      href: "/tournaments/t1/events/sabre/tableau?q=Yan%20Wang",
    },
  ])("on an event's tab, opens $name", async ({ bouts, tiles, badge, href }) => {
    mockBouts(bouts);
    renderEventList();

    fireEvent.click(screen.getByRole("button", { name: /^yan wang/i }));

    const dialog = await screen.findByRole("dialog", { name: "Yan Wang" });
    const link = await within(dialog).findByRole("link", { name: "Go to bout" });
    expect(link).toHaveAttribute("href", href);
    expect(within(dialog).getByText("Cadet Men's Sabre")).toBeInTheDocument();
    expect(within(dialog).getByText(badge)).toBeInTheDocument();
    expect(
      Array.from(dialog.querySelectorAll("[data-slot=stat-tile]")).map((tile) => tile.textContent),
    ).toEqual(tiles);
  });

  it("on an event's tab, fetches the next bout again when the dialog reopens", async () => {
    mockBouts([{ id: "b1", status: "active", pool_id: "p3", pool_number: 3, round_size: null }]);
    renderEventList();
    const row = screen.getByRole("button", { name: /^yan wang/i });

    fireEvent.click(row);
    const first = await screen.findByRole("dialog", { name: "Yan Wang" });
    expect(await within(first).findByRole("link", { name: "Go to bout" })).toHaveAttribute(
      "href",
      "/tournaments/t1/events/sabre/pooling/p3?bout=b1",
    );
    fireEvent.click(within(first).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    // b1 ended and b2 started while the dialog was closed.
    mockBouts([
      { id: "b1", status: "ended", pool_id: "p3", pool_number: 3, round_size: null },
      { id: "b2", status: "active", pool_id: "p3", pool_number: 3, round_size: null },
    ]);
    fireEvent.click(row);

    const second = await screen.findByRole("dialog", { name: "Yan Wang" });
    expect(await within(second).findByRole("link", { name: "Go to bout" })).toHaveAttribute(
      "href",
      "/tournaments/t1/events/sabre/pooling/p3?bout=b2",
    );
  });

  it("on an event's tab, says when the fencer has no bouts left", async () => {
    mockBouts([{ id: "b1", status: "ended", pool_id: "p3", pool_number: 3, round_size: null }]);
    renderEventList();

    fireEvent.click(screen.getByRole("button", { name: /^yan wang/i }));

    const dialog = await screen.findByRole("dialog", { name: "Yan Wang" });
    expect(await within(dialog).findByText("No upcoming bouts")).toBeInTheDocument();
    expect(within(dialog).queryByRole("link")).not.toBeInTheDocument();
  });
});
