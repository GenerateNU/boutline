import type { TournamentEvent } from "@/features/event/types/event";

import { getTournamentPools } from "@/app/admin/tournaments/(dashboard)/[tournamentId]/referees/_services/get-tournament-pools";

const EVENTS = [
  { id: "e-1", name: "Y14 Foil" },
  { id: "e-2", name: "Cadet Epee" },
  { id: "e-3", name: "Empty Sabre" },
] as TournamentEvent[];

const YAN = { id: "y-1", first_name: "Yan", last_name: "Wang" };

const SHEETS = [
  { id: "p-1", event_id: "e-1", number: 1, status: "ended", referee: null, bouts: [{ id: "b-1", slot: 1, status: "ended", referee: null }] },
  {
    id: "p-2",
    event_id: "e-1",
    number: 2,
    status: "upcoming",
    referee: YAN,
    bouts: [
      { id: "b-2", slot: 1, status: "active", referee: null },
      { id: "b-3", slot: 2, status: "upcoming", referee: YAN },
    ],
  },
  { id: "p-3", event_id: "e-2", number: 1, status: "active", referee: null, bouts: [] },
];

function sheetsResponse(offset: number, total = SHEETS.length) {
  return { ok: true, status: 200, json: async () => ({ data: offset === 0 ? SHEETS : [], total, limit: 100, offset }) };
}

describe("getTournamentPools", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
    fetchMock.mockImplementation(async (url: URL) => sheetsResponse(Number(new URL(url).searchParams.get("offset"))));
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it("nests each event's pools and bouts, flagging open pools, upcoming bouts and who referees them", async () => {
    expect(await getTournamentPools("t-1", EVENTS)).toEqual([
      {
        id: "e-1",
        name: "Y14 Foil",
        pools: [
          {
            id: "p-1",
            label: "Pool 1",
            open: false,
            referee: null,
            bouts: [{ id: "b-1", label: "Bout 1", upcoming: false, referee: null }],
          },
          {
            id: "p-2",
            label: "Pool 2",
            open: true,
            referee: { id: "y-1", name: "Yan Wang" },
            bouts: [
              { id: "b-2", label: "Bout 1", upcoming: false, referee: null },
              { id: "b-3", label: "Bout 2", upcoming: true, referee: { id: "y-1", name: "Yan Wang" } },
            ],
          },
        ],
      },
      { id: "e-2", name: "Cadet Epee", pools: [{ id: "p-3", label: "Pool 1", open: true, referee: null, bouts: [] }] },
      { id: "e-3", name: "Empty Sabre", pools: [] },
    ]);
  });

  it.each([
    { name: "one request for the whole tournament", total: SHEETS.length, want: ["?tournament_id=t-1&limit=100&offset=0"] },
    {
      name: "a request per further page",
      total: 250,
      want: [
        "?tournament_id=t-1&limit=100&offset=0",
        "?tournament_id=t-1&limit=100&offset=100",
        "?tournament_id=t-1&limit=100&offset=200",
      ],
    },
  ])("makes $name", async ({ total, want }) => {
    fetchMock.mockImplementation(async (url: URL) => sheetsResponse(Number(new URL(url).searchParams.get("offset")), total));

    await getTournamentPools("t-1", EVENTS);

    expect(fetchMock.mock.calls.map(([url]) => new URL(url).search)).toEqual(want);
  });

  it("makes no request for a tournament without events", async () => {
    expect(await getTournamentPools("t-1", [])).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
