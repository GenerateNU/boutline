import { getEventResults } from "./get-event-results";

describe("getEventResults", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it("returns every page of the event's results", async () => {
    fetchMock.mockImplementation(async (url: URL) => {
      const offset = Number(url.searchParams.get("offset"));
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: [{ competitor_id: `c${offset}` }], total: 101, limit: 100, offset }),
      };
    });

    const results = await getEventResults("e1");

    expect(results.map(({ competitor_id }) => competitor_id)).toEqual(["c0", "c100"]);
    for (const [url] of fetchMock.mock.calls) {
      expect(new URL(url).pathname).toBe("/api/v1/events/e1/results");
      expect(new URL(url).searchParams.get("limit")).toBe("100");
    }
  });

  it("throws when the backend responds with an error status", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });

    await expect(getEventResults("e1")).rejects.toThrow(
      "Request failed with status 500",
    );
  });
});
