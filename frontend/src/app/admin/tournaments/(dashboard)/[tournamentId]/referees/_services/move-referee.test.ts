import { moveReferee } from "./move-referee";

describe("moveReferee", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
    fetchMock.mockResolvedValue({ ok: true, status: 204, json: async () => ({}) });
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it.each([
    {
      name: "assigns a bout",
      from: null,
      to: { poolId: "p-1", boutId: "b-1" },
      body: { to: { pool_id: "p-1", bout_id: "b-1" } },
    },
    {
      name: "moves from a pool to a bout",
      from: { poolId: "p-1", boutId: "" },
      to: { poolId: "p-1", boutId: "b-1" },
      body: { from: { pool_id: "p-1" }, to: { pool_id: "p-1", bout_id: "b-1" } },
    },
    {
      name: "moves from a bout to a pool",
      from: { poolId: "p-1", boutId: "b-1" },
      to: { poolId: "p-2", boutId: "" },
      body: { from: { pool_id: "p-1", bout_id: "b-1" }, to: { pool_id: "p-2" } },
    },
  ])("$name in one request", async ({ from, to, body }) => {
    await moveReferee("t/1", "r-1", from, to);

    const [url, init] = fetchMock.mock.calls[0];
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(url).toBe("/api/v1/tournaments/t%2F1/users/r-1/assignment");
    expect(init.method).toBe("PUT");
    expect(JSON.parse(init.body)).toEqual(body);
  });

  it("rejects when the backend refuses", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 409, json: async () => ({ detail: "Bout already started" }) });

    await expect(moveReferee("t-1", "r-1", null, { poolId: "p-1", boutId: "" })).rejects.toThrow(
      "Bout already started",
    );
  });
});
