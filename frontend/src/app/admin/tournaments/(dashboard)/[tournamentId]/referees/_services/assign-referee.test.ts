import { assignReferee } from "@/app/admin/tournaments/(dashboard)/[tournamentId]/referees/_services/assign-referee";

describe("assignReferee", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it.each([
    { name: "a bout", target: { poolId: "p-1", boutId: "b/1" }, path: "/api/v1/bouts/b%2F1" },
    { name: "a pool", target: { poolId: "p-1", boutId: "" }, path: "/api/v1/pools/p-1" },
  ])("patches $name with the referee", async ({ target, path }) => {
    await assignReferee("r-1", target);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(path);
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ referee_id: "r-1" });
  });

  it("rejects when the backend refuses", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 409, json: async () => ({ detail: "Already assigned" }) });

    await expect(assignReferee("r-1", { poolId: "p-1", boutId: "" })).rejects.toThrow("Already assigned");
  });
});
