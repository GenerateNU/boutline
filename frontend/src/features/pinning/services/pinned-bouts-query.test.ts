import { fetchPinnedTableaus } from "@/features/pinning/services/pinned-bouts-query";

const FENCER = { id: "f1", first_name: "Maya", last_name: "Chen", club: null, seed: 1 };
const BOUT = {
  id: "b1",
  slot: 1,
  status: "upcoming",
  location: null,
  top: FENCER,
  bottom: { ...FENCER, id: "f2", seed: 4 },
  top_score: null,
  bottom_score: null,
  winner_id: null,
};

describe("fetchPinnedTableaus", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  function respondWith(data: unknown[]) {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ data }) });
  }

  it("loads every event's tableau in one request, keyed by event", async () => {
    respondWith([
      { event_id: "e1", rounds: [{ size: 2, bouts: [BOUT] }] },
      { event_id: "e2", rounds: [] },
    ]);

    const tableaus = await fetchPinnedTableaus(["e1", "e2"]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = new URL(fetchMock.mock.calls[0][0] as string, "http://localhost");
    expect(url.pathname).toBe("/api/v1/tableaus");
    expect(url.searchParams.get("event_ids")).toBe("e1,e2");
    expect(Object.keys(tableaus)).toEqual(["e1", "e2"]);
    expect(tableaus.e1.rounds[0].bouts[0]).toMatchObject({ id: "b1", number: 1, top: { firstName: "Maya", club: "" } });
    expect(tableaus.e2.rounds).toEqual([]);
  });

  it("leaves out an event the response omits", async () => {
    respondWith([{ event_id: "e1", rounds: [] }]);

    expect(Object.keys(await fetchPinnedTableaus(["e1", "gone"]))).toEqual(["e1"]);
  });

  it("makes no request when nothing is pinned", async () => {
    expect(await fetchPinnedTableaus([])).toEqual({});
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes the abort signal to the request", async () => {
    respondWith([]);
    const controller = new AbortController();

    await fetchPinnedTableaus(["e1"], controller.signal);

    controller.abort();
    expect((fetchMock.mock.calls[0][1] as RequestInit).signal?.aborted).toBe(true);
  });
});
