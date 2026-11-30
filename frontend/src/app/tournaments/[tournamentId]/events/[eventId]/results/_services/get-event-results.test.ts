import { getEventResults } from "./get-event-results";

const result = (overrides: Record<string, unknown> = {}) => ({
  place: 1,
  competitor_id: "c-1",
  first_name: "Maya",
  last_name: "Chen",
  club: "Boston Fencing Club",
  rating: "A",
  rating_year: 26,
  decided_by: "pool",
  ...overrides,
});

describe("getEventResults", () => {
  const fetchMock = jest.fn();

  function respondWith(body: unknown) {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => body });
  }

  const page = (data: unknown[], total: number, offset = 0) => ({ data, total, limit: 100, offset });

  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it.each([
    { name: "a plain id", eventId: "e-1", wantPath: "/api/v1/events/e-1/results" },
    { name: "an id needing encoding", eventId: "a/b c", wantPath: "/api/v1/events/a%2Fb%20c/results" },
  ])("requests the first page for $name", async ({ eventId, wantPath }) => {
    respondWith(page([], 0));

    await getEventResults(eventId);

    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.pathname).toBe(wantPath);
    expect(url.searchParams.get("limit")).toBe("100");
    expect(url.searchParams.get("offset")).toBe("0");
  });

  it("fetches the remaining pages and keeps the API order", async () => {
    const firstPage = Array.from({ length: 100 }, (_, i) => result({ competitor_id: `c-${i + 1}`, place: i + 1 }));
    const secondPage = Array.from({ length: 50 }, (_, i) => result({ competitor_id: `c-${i + 101}`, place: i + 101 }));
    respondWith(page(firstPage, 150));
    respondWith(page(secondPage, 150, 100));

    const fencers = await getEventResults("e-1");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new URL(fetchMock.mock.calls[1][0] as string).searchParams.get("offset")).toBe("100");
    expect(fencers.map((f) => f.id)).toEqual(Array.from({ length: 150 }, (_, i) => `c-${i + 1}`));
  });

  it("maps the response to ResultFencer", async () => {
    respondWith(page([result(), result({ competitor_id: "c-2", club: null, rating: "U", rating_year: null })], 2));

    const [withClub, withoutClub] = await getEventResults("e-1");

    expect(withClub).toEqual({
      id: "c-1",
      firstName: "Maya",
      lastName: "Chen",
      club: "Boston Fencing Club",
      rating: "A26",
      place: 1,
    });
    expect(withoutClub).toMatchObject({ id: "c-2", club: "", rating: "U" });
  });

  it("preserves tied places without renumbering", async () => {
    respondWith(
      page(
        [
          result({ competitor_id: "c-1", place: 1 }),
          result({ competitor_id: "c-2", place: 1 }),
          result({ competitor_id: "c-3", place: 3 }),
          result({ competitor_id: "c-4", place: 3 }),
        ],
        4,
      ),
    );

    const fencers = await getEventResults("e-1");

    expect(fencers.map((f) => f.place)).toEqual([1, 1, 3, 3]);
  });
});
