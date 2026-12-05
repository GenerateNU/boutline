import { getPoolStageResults } from "./get-pool-stage-results";

describe("getPoolStageResults", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it("returns the first page of the event's results with its options", async () => {
    const list = {
      data: [{ competitor_id: "c1" }],
      total: 120,
      limit: 50,
      offset: 0,
      options: { statuses: ["pending"], pool_numbers: [1, 2] },
    };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => list });

    await expect(getPoolStageResults("e1")).resolves.toEqual(list);

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe("/api/v1/events/e1/pool-stage-results");
    expect(url.searchParams.get("limit")).toBe("50");
    expect(url.searchParams.get("offset")).toBe("0");
    expect(url.searchParams.has("q")).toBe(false);
  });

  it("throws when the backend responds with an error status", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404 });

    await expect(getPoolStageResults("e1")).rejects.toThrow("Request failed with status 404");
  });
});
