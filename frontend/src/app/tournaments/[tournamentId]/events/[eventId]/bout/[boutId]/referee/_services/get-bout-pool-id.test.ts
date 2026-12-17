import { getBoutPoolId } from "@/app/tournaments/[tournamentId]/events/[eventId]/bout/[boutId]/referee/_services/get-bout-pool-id";

describe("getBoutPoolId", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it.each([
    { name: "a pool bout's pool", poolId: "p1" },
    { name: "null for a bout outside the pool stage", poolId: null },
  ])("returns $name", async ({ poolId }) => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: "b1", pool_id: poolId }) });

    await expect(getBoutPoolId("b1")).resolves.toBe(poolId);
    expect(new URL(fetchMock.mock.calls[0][0]).pathname).toBe("/api/v1/bouts/b1");
  });

  it.each([404, 422])("returns null when the backend answers %i", async (status) => {
    fetchMock.mockResolvedValue({ ok: false, status });

    await expect(getBoutPoolId("missing")).resolves.toBeNull();
  });

  it("throws on any other error status", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });

    await expect(getBoutPoolId("b1")).rejects.toThrow("Request failed with status 500");
  });
});
