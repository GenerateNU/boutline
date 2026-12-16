import { getTableau } from "./get-tableau";

const fencer = (id: string, first: string, last: string, club: string | null, seed: number) => ({
  id,
  first_name: first,
  last_name: last,
  club,
  seed,
});

const NO_CLUB = fencer("f-9", "Ana", "Silva", null, 9);
const MAYA = fencer("f-1", "Maya", "Chen", "Boston Fencing Club", 1);
const KENJI = fencer("f-4", "Kenji", "Tanaka", "Northeastern Fencing", 4);

describe("getTableau", () => {
  const fetchMock = jest.fn();

  function respondWith(body: unknown) {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });
  }

  beforeEach(() => {
    global.fetch = fetchMock;
    respondWith({ rounds: [] });
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it("requests the event's tableau with an id needing encoding", async () => {
    await getTableau("a/b c");

    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.pathname).toBe("/api/v1/events/a%2Fb%20c/tableau");
  });

  it("maps the response to the Tableau shape", async () => {
    respondWith({
      rounds: [
        {
          size: 4,
          bouts: [
            { id: "b-1", slot: 1, status: "ended", location: "Strip 3", top: MAYA, bottom: KENJI, top_score: 15, bottom_score: 9, winner_id: "f-1" },
          ],
        },
        { size: 2, bouts: [] },
      ],
    });

    await expect(getTableau("e-1")).resolves.toEqual({
      rounds: [
        {
          id: "4",
          size: 4,
          name: "Semi-finals",
          boutName: "Semi-final",
          bouts: [
            {
              id: "b-1",
              number: 1,
              status: "ended",
              location: "Strip 3",
              top: {
                id: "f-1",
                firstName: "Maya",
                lastName: "Chen",
                club: "Boston Fencing Club",
                seed: 1,
              },
              bottom: {
                id: "f-4",
                firstName: "Kenji",
                lastName: "Tanaka",
                club: "Northeastern Fencing",
                seed: 4,
              },
              topScore: 15,
              bottomScore: 9,
              winnerId: "f-1",
            },
          ],
        },
        { id: "2", size: 2, name: "Finals", boutName: "Final", bouts: [] },
      ],
    });
  });

  it("maps a tied bout's winner and leaves a null winner undefined", async () => {
    respondWith({
      rounds: [
        {
          size: 2,
          bouts: [
            { id: "b-1", slot: 1, status: "ended", top: MAYA, bottom: KENJI, top_score: 5, bottom_score: 5, winner_id: "f-4" },
            { id: "b-2", slot: 2, status: "active", top: MAYA, bottom: KENJI, top_score: 1, bottom_score: 0, winner_id: null },
          ],
        },
      ],
    });

    const { rounds } = await getTableau("e-1");

    expect(rounds[0].bouts.map((b) => b.winnerId)).toEqual(["f-4", undefined]);
  });

  it("turns null scores and a null location into undefined", async () => {
    respondWith({
      rounds: [
        {
          size: 2,
          bouts: [
            { id: "b-1", slot: 1, status: "upcoming", location: null, top: MAYA, bottom: KENJI, top_score: null, bottom_score: null },
          ],
        },
      ],
    });

    const { rounds } = await getTableau("e-1");

    expect(rounds[0].bouts[0].topScore).toBeUndefined();
    expect(rounds[0].bouts[0].bottomScore).toBeUndefined();
    expect(rounds[0].bouts[0].location).toBeUndefined();
  });

  it("turns a null club on the top fencer into an empty string", async () => {
    respondWith({
      rounds: [
        {
          size: 2,
          bouts: [{ id: "b-1", slot: 1, status: "upcoming", top: NO_CLUB, bottom: KENJI, top_score: null, bottom_score: null }],
        },
      ],
    });

    const { rounds } = await getTableau("e-1");

    expect(rounds[0].bouts[0].top.club).toBe("");
  });

  it("keeps a bout's upcoming status", async () => {
    respondWith({
      rounds: [
        {
          size: 2,
          bouts: [{ id: "b-1", slot: 1, status: "upcoming", top: MAYA, bottom: KENJI, top_score: null, bottom_score: null }],
        },
      ],
    });

    const { rounds } = await getTableau("e-1");

    expect(rounds[0].bouts[0].status).toBe("upcoming");
  });

  it("passes an undrawn tableau through as no rounds", async () => {
    await expect(getTableau("e-1")).resolves.toEqual({ rounds: [] });
  });

  it("throws when the backend responds with an error status", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404 });

    await expect(getTableau("e-1")).rejects.toThrow("Request failed with status 404");
  });
});
