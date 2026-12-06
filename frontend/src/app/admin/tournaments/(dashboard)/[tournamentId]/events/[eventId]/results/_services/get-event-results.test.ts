import { getEventResults } from "./get-event-results";

describe("getEventResults", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it("returns the first page of results", async () => {
    const body = { data: [{ place: 1 }], total: 30, limit: 20, offset: 0 };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

    await expect(getEventResults("e1")).resolves.toEqual(body);

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe("/api/v1/events/e1/results");
    expect(url.searchParams.get("limit")).toBe("20");
    expect(url.searchParams.get("offset")).toBe("0");
  });

  it("throws when the backend responds with an error status", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });

    await expect(getEventResults("e1")).rejects.toThrow(
      "Request failed with status 500",
    );
  });
});
