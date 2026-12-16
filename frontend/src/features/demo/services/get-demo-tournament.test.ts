import { getDemoTournament } from "@/features/demo/services/get-demo-tournament";

describe("getDemoTournament", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it("returns the parsed state on 200", async () => {
    const body = { tournament_id: "t1", stage: "pools", can_reset: true };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

    await expect(getDemoTournament("t1")).resolves.toEqual(body);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/demo/tournaments/t1");
  });

  it.each([403, 404])("returns null on %i", async (status) => {
    fetchMock.mockResolvedValue({ ok: false, status });

    await expect(getDemoTournament("t1")).resolves.toBeNull();
  });

  it("throws on any other error status", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });

    await expect(getDemoTournament("t1")).rejects.toThrow("Request failed with status 500");
  });
});
