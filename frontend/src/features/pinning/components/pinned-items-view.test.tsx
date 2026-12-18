import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";
import { PinnedItemsView } from "@/features/pinning/components/pinned-items-view";
import { PINNED_STORAGE_KEY } from "@/features/pinning/lib/pinned-storage";
import type { PinnedItems } from "@/features/pinning/types/pinning";
import type { Competitor } from "@/features/competitor/types/competitor";

function fencer(id: string, firstName: string, tournamentId = "t1"): Competitor {
  return { id, eventId: "e1", tournamentId, firstName, lastName: "Smith", rating: "A", ratingYear: 26, team: "", checkedInAt: null, gender: "M", birthdate: "2004-10-31", division: "New England" };
}

const ANN = fencer("ann-smith", "Ann");
const CARA = fencer("cara-smith", "Cara", "t2");
const POOL_ONE = buildPool({
  number: 1,
  fencers: [
    ["Ann", "Smith", ""],
    ["First", "Last", ""],
  ],
  bouts: [[1, 2, 5, 3]],
});
const POOL_TWO = buildPool({
  number: 2,
  fencers: [
    ["Dee", "Jones", ""],
    ["Eve", "Jones", ""],
  ],
});

// Ann's events, earliest first, as GET /competitors/{id}/events returns them.
const ANN_EVENTS = [
  { id: "e2", tournament_id: "t1", name: "Womens Epee", status: "ended", start_time: "2026-12-05T13:30:00Z" },
  { id: "e1", tournament_id: "t1", name: "Mens Foil", status: "active", start_time: "2026-12-06T09:00:00Z" },
];

const EVENT_NAMES = { e1: "Mens Foil", e2: "Womens Epee" };

function tableauFencer(id: string, firstName: string, lastName: string, seed: number) {
  return { id, first_name: firstName, last_name: lastName, club: null, seed };
}

function tableauBout(id: string, slot: number) {
  return {
    id,
    slot,
    status: "upcoming",
    location: null,
    top: tableauFencer("maya", "Maya", "Chen", 1),
    bottom: tableauFencer("kenji", "Kenji", "Tanaka", 4),
    top_score: null,
    bottom_score: null,
    winner_id: null,
  };
}

// Mens Foil's tableau, as GET /events/e1/tableau returns it, and GET /tableaus returns it for e1.
const MENS_FOIL_TABLEAU = {
  rounds: [
    { size: 4, bouts: [tableauBout("semi-1", 1), tableauBout("semi-2", 2)] },
    { size: 2, bouts: [tableauBout("final", 1)] },
  ],
};

const NO_PINS: PinnedItems = { fencerIds: [], bouts: [], clubs: [], pools: [], tableaus: [] };
const ALL_PINS: PinnedItems = {
  fencerIds: [],
  bouts: [
    { tournamentId: "t1", eventId: "e1", id: "semi-2" },
    { tournamentId: "t2", eventId: "e2", id: "other" },
  ],
  clubs: [
    { tournamentId: "t1", name: "Alpha FC" },
    { tournamentId: "t2", name: "Beta FC" },
  ],
  pools: [
    { tournamentId: "t1", eventId: "e1", id: "pool-1" },
    { tournamentId: "t2", eventId: "e2", id: "pool-2" },
  ],
  tableaus: [
    { tournamentId: "t1", eventId: "e1" },
    { tournamentId: "t2", eventId: "e2" },
  ],
};

function respond(body: unknown) {
  return { ok: true, status: 200, json: async () => body };
}

function list(data: unknown[]) {
  return respond({ data, total: data.length, limit: data.length, offset: 0 });
}

// A request whose path matches `failing` rejects, as if the network dropped it.
function mockApi(failing?: RegExp) {
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const { pathname, searchParams } = new URL(String(input), "http://localhost");
    if (failing?.test(pathname)) {
      throw new Error("Network down");
    }
    const ids = searchParams.get("ids")?.split(",") ?? [];
    if (pathname.endsWith("/competitors/ann-smith/events")) {
      return respond({ data: ANN_EVENTS });
    }
    if (pathname.endsWith("/bouts")) {
      return respond({ data: [] });
    }
    if (pathname.endsWith("/competitors")) {
      return list([ANN, CARA].filter(({ id }) => ids.includes(id)));
    }
    if (pathname.endsWith("/pool-sheets")) {
      const pools = [POOL_ONE, POOL_TWO];
      return list(searchParams.has("ids") ? pools.filter(({ id }) => ids.includes(id)) : pools);
    }
    if (pathname.endsWith("/tableaus")) {
      const eventIds = searchParams.get("event_ids")?.split(",") ?? [];
      return respond({
        data: eventIds.map((eventId) => ({ event_id: eventId, ...(eventId === "e1" ? MENS_FOIL_TABLEAU : { rounds: [] }) })),
      });
    }
    if (pathname.endsWith("/events/e1/tableau")) {
      return respond(MENS_FOIL_TABLEAU);
    }
    return respond({ rounds: [] });
  }) as jest.Mock;
}

function seed(pinned: Partial<PinnedItems>) {
  window.sessionStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify({ ...NO_PINS, ...pinned }));
}

function storedPins(): PinnedItems {
  return JSON.parse(window.sessionStorage.getItem(PINNED_STORAGE_KEY) ?? "{}");
}

// Unpins through the confirmation. Unpinning refetches the remaining pins without
// changing what's shown, so the macrotask lets that refetch settle inside act.
async function unpin(button: string) {
  fireEvent.click(await screen.findByRole("button", { name: button }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Unpin" }));
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

describe("PinnedItemsView", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    mockApi();
  });

  it("lists All's sections in order, each with its empty message", async () => {
    render(<PinnedItemsView eventNames={EVENT_NAMES} />);

    await screen.findByText("No pinned fencers yet");
    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "Fencers",
      "Clubs",
      "Pools",
      "Tableaus",
      "Bouts",
    ]);
    expect(screen.getByText("No pinned clubs yet")).toBeInTheDocument();
    expect(screen.getByText("No pinned pools yet")).toBeInTheDocument();
    expect(screen.getByText("No pinned tableaus yet")).toBeInTheDocument();
    expect(screen.getByText("No pinned bouts yet")).toBeInTheDocument();
  });

  it("opens a pinned fencer's events in the Fencers tab's dialog", async () => {
    seed({ fencerIds: ["ann-smith"] });
    render(<PinnedItemsView eventNames={EVENT_NAMES} />);

    fireEvent.click(await screen.findByRole("button", { name: /^Ann Smith/ }));

    const dialog = await screen.findByRole("dialog", { name: "Ann Smith" });
    const rows = await within(dialog).findAllByRole("link");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Dec 5 · 1:30 PMWomens EpeeCompleted",
      "Dec 6 · 9:00 AMMens FoilIn Progress",
    ]);
    expect(rows[1]).toHaveAttribute("href", "/tournaments/t1/events/e1/pooling?fencer=Ann%20Smith");
  });

  it("unpins the fencer once the unpin is confirmed", async () => {
    seed({ fencerIds: ["ann-smith"] });
    render(<PinnedItemsView eventNames={EVENT_NAMES} />);

    await unpin("Unpin Ann Smith");

    expect(await screen.findByText("No pinned fencers yet")).toBeInTheDocument();
    expect(storedPins().fencerIds).toEqual([]);
  });

  it.each([
    { name: "only that tournament's fencers", tournamentId: "t1", wantCara: false },
    { name: "every fencer without a tournament", tournamentId: undefined, wantCara: true },
  ])("shows $name", async ({ tournamentId, wantCara }) => {
    seed({ fencerIds: ["ann-smith", "cara-smith"] });
    render(<PinnedItemsView tournamentId={tournamentId} eventNames={EVENT_NAMES} />);

    expect(await screen.findByRole("button", { name: /^Ann Smith/ })).toBeInTheDocument();
    expect(Boolean(screen.queryByRole("button", { name: /^Cara Smith/ }))).toBe(wantCara);
  });

  it("renders pinned clubs, pools and tableaus scoped to the tournament", async () => {
    seed(ALL_PINS);
    render(<PinnedItemsView tournamentId="t1" eventNames={EVENT_NAMES} />);

    expect(await screen.findByRole("link", { name: /Alpha FC/ })).toHaveAttribute(
      "href",
      "/tournaments/t1/clubs/Alpha%20FC",
    );
    expect(screen.getByRole("link", { name: /Mens Foil/ })).toHaveAttribute(
      "href",
      "/tournaments/t1/events/e1/tableau",
    );
    // Pools from different events can share a title, so each card is labelled with its event.
    expect(screen.getByRole("heading", { name: "Pool 1 · Strip 1" }).closest("li")).toHaveTextContent("Mens Foil");
    expect(screen.getByRole("link", { name: "View pool" })).toHaveAttribute(
      "href",
      "/tournaments/t1/events/e1/pooling/pool-1",
    );
    expect(screen.queryByText(/Beta FC|Womens Epee|Pool 2/)).not.toBeInTheDocument();
  });

  it("sorts clubs by name, pools by event, and tableaus by event", async () => {
    seed({
      clubs: [
        { tournamentId: "t1", name: "Zeta FC" },
        { tournamentId: "t1", name: "alpha fc" },
      ],
      // Pool 1 is in Womens Epee, so Mens Foil's Pool 2 leads.
      pools: [
        { tournamentId: "t1", eventId: "e2", id: "pool-1" },
        { tournamentId: "t1", eventId: "e1", id: "pool-2" },
      ],
      tableaus: [
        { tournamentId: "t1", eventId: "e2" },
        { tournamentId: "t1", eventId: "e1" },
      ],
    });
    render(<PinnedItemsView tournamentId="t1" eventNames={EVENT_NAMES} />);

    const titlesIn = (section: string) =>
      within(screen.getByRole("heading", { name: section }).closest("section")!)
        .getAllByRole("listitem")
        .map((item) => item.querySelector("[data-slot=card-title], h3")?.textContent);

    await screen.findByRole("link", { name: /Zeta FC/ });
    expect(titlesIn("Clubs")).toEqual(["alpha fc", "Zeta FC"]);
    expect(titlesIn("Pools")).toEqual(["Pool 2 · Strip 2", "Pool 1 · Strip 1"]);
    expect(titlesIn("Tableaus")).toEqual(["Mens Foil", "Womens Epee"]);
  });

  it("renders the tournament's pinned bouts under their event, from the first round to the final", async () => {
    seed({
      bouts: [
        { tournamentId: "t1", eventId: "e1", id: "final" },
        { tournamentId: "t1", eventId: "e1", id: "semi-2" },
        // Gone from the tableau, so it's left out.
        { tournamentId: "t1", eventId: "e1", id: "redrawn" },
        { tournamentId: "t2", eventId: "e2", id: "other" },
      ],
    });
    render(<PinnedItemsView tournamentId="t1" eventNames={EVENT_NAMES} tab="bouts" />);

    await screen.findAllByRole("button", { name: "Unpin Maya Chen vs Kenji Tanaka" });
    const items = within(screen.getByRole("heading", { name: "Bouts" }).closest("section")!).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringMatching(/^Mens FoilSemi-final 2.*Maya Chen.*Kenji Tanaka/),
      expect.stringMatching(/^Mens FoilFinal.*Maya Chen.*Kenji Tanaka/),
    ]);
  });

  it("renders every tournament's clubs, pools and tableaus without a tournament", async () => {
    seed(ALL_PINS);
    render(<PinnedItemsView eventNames={EVENT_NAMES} />);

    expect(await screen.findByRole("link", { name: /Beta FC/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Womens Epee/ })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "View pool" })).toHaveLength(2);
  });

  it.each([
    { kind: "pool", field: "pools", button: "Unpin Pool 1 · Strip 1", empty: "No pinned pools yet" },
    { kind: "bout", field: "bouts", button: "Unpin Maya Chen vs Kenji Tanaka", empty: "No pinned bouts yet" },
  ] as const)("unpins the $kind once the unpin is confirmed", async ({ field, button, empty }) => {
    seed({ [field]: ALL_PINS[field] });
    render(<PinnedItemsView tournamentId="t1" eventNames={EVENT_NAMES} />);

    await unpin(button);

    expect(await screen.findByText(empty)).toBeInTheDocument();
    expect(storedPins()[field].map((item) => item.tournamentId)).toEqual(["t2"]);
  });

  it.each([
    { kind: "fencer", pins: { fencerIds: ["ann-smith"] }, button: "Unpin Ann Smith", title: "Unpin Ann Smith?" },
  ])("asks before unpinning the $kind and keeps it on Cancel", async ({ pins, button, title }) => {
    seed(pins);
    render(<PinnedItemsView tournamentId="t1" eventNames={EVENT_NAMES} />);

    fireEvent.click(await screen.findByRole("button", { name: button }));
    const dialog = screen.getByRole("dialog", { name: title });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: button })).toBeInTheDocument();
    expect(storedPins()).toEqual({ ...NO_PINS, ...pins });
  });

  it.each([
    { tab: "fencers", shows: "No pinned fencers yet", hides: "No pinned clubs yet" },
    { tab: "clubs", shows: "No pinned clubs yet", hides: "No pinned pools yet" },
    { tab: "pools", shows: "No pinned pools yet", hides: "No pinned tableaus yet" },
    { tab: "tableaus", shows: "No pinned tableaus yet", hides: "No pinned clubs yet" },
    { tab: "bouts", shows: "No pinned bouts yet", hides: "No pinned tableaus yet" },
  ] as const)("shows only its section on the $tab tab", async ({ tab, shows, hides }) => {
    render(<PinnedItemsView eventNames={EVENT_NAMES} tab={tab} />);

    expect(await screen.findByText(shows)).toBeInTheDocument();
    expect(screen.queryByText(hides)).not.toBeInTheDocument();
  });

  it.each([
    {
      case: "pinned fencers",
      failing: /\/competitors$/,
      section: "Fencers",
      stillShown: { role: "heading", name: "Pool 1 · Strip 1" },
    },
    {
      case: "pinned bouts",
      failing: /\/tableaus$/,
      section: "Bouts",
      stillShown: { role: "button", name: "Unpin Ann Smith" },
    },
  ])("keeps the other sections when $case fail to load", async ({ failing, section, stillShown }) => {
    mockApi(failing);
    seed({ ...ALL_PINS, fencerIds: ["ann-smith"] });
    render(<PinnedItemsView tournamentId="t1" eventNames={EVENT_NAMES} />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Network down");
    expect(within(alert.closest("section")!).getByRole("heading", { level: 2 })).toHaveTextContent(section);
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByRole(stillShown.role, { name: stillShown.name })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Unpin Alpha FC" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Unpin Mens Foil" })).toBeInTheDocument();
  });

  it("keeps the fencer cards and shows the error in the dialog when events fail to load", async () => {
    mockApi(/\/events$/);
    seed({ fencerIds: ["ann-smith"] });
    render(<PinnedItemsView eventNames={EVENT_NAMES} />);

    fireEvent.click(await screen.findByRole("button", { name: /^Ann Smith/ }));

    const dialog = await screen.findByRole("dialog", { name: "Ann Smith" });
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Network down");
  });

  it("shows an Updated caption under the Pools and Bouts headings", async () => {
    render(<PinnedItemsView eventNames={EVENT_NAMES} />);

    await screen.findByText("No pinned pools yet");
    for (const name of ["Pools", "Bouts"]) {
      const section = screen.getByRole("heading", { name }).closest("section")!;
      expect(within(section).getByText("Updated just now")).toBeInTheDocument();
    }
  });

  it("keeps the other pinned pools shown while an unpin reloads", async () => {
    seed({
      pools: [
        { tournamentId: "t1", eventId: "e1", id: "pool-1" },
        { tournamentId: "t1", eventId: "e1", id: "pool-2" },
      ],
    });
    render(<PinnedItemsView tournamentId="t1" eventNames={EVENT_NAMES} tab="pools" />);
    await screen.findByRole("heading", { name: "Pool 2 · Strip 2" });

    const fetchMock = global.fetch as jest.Mock;
    const realFetch = fetchMock.getMockImplementation()!;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    fetchMock.mockImplementation(async (...args: [RequestInfo | URL]) => {
      await gate;
      return realFetch(...args);
    });

    fireEvent.click(screen.getByRole("button", { name: "Unpin Pool 1 · Strip 1" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Unpin" }));

    await waitFor(() => expect(screen.queryByRole("heading", { name: "Pool 1 · Strip 1" })).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Pool 2 · Strip 2" })).toBeInTheDocument();
    expect(screen.queryByText("No pinned pools yet")).not.toBeInTheDocument();
    await act(async () => release());
  });

  describe("polling", () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("refreshes a pinned pool in place after 10 seconds", async () => {
      seed({ pools: [{ tournamentId: "t1", eventId: "e1", id: "pool-1" }] });
      render(<PinnedItemsView tournamentId="t1" eventNames={EVENT_NAMES} tab="pools" />);
      await act(async () => {
        await jest.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByRole("heading", { name: "Pool 1 · Strip 1" })).toBeInTheDocument();

      const realFetch = (global.fetch as jest.Mock).getMockImplementation()!;
      (global.fetch as jest.Mock).mockImplementation(async (input: RequestInfo | URL) => {
        const response = await realFetch(input);
        return String(input).includes("/pool-sheets")
          ? respond({ data: [{ ...POOL_ONE, strip: "Strip 9" }], total: 1, limit: 1, offset: 0 })
          : response;
      });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(10_000);
      });

      expect(screen.getByRole("heading", { name: "Pool 1 · Strip 9" })).toBeInTheDocument();
    });
  });
});
