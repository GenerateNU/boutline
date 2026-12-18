import { getUnfinishedBouts } from "@/app/admin/tournaments/(dashboard)/[tournamentId]/_services/get-unfinished-bouts";

const TOTALS: Record<string, number> = { active: 2, upcoming: 9 };

describe("getUnfinishedBouts", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it("counts the tournament's active and upcoming bouts", async () => {
    fetchMock.mockImplementation(async (url: URL) => ({
      ok: true,
      status: 200,
      json: async () => ({ data: [], total: TOTALS[url.searchParams.get("status")!], limit: 1, offset: 0 }),
    }));

    expect(await getUnfinishedBouts("t1")).toEqual({ active: 2, upcoming: 9 });
    for (const [url] of fetchMock.mock.calls) {
      expect(new URL(url).searchParams.get("tournament_id")).toBe("t1");
    }
  });

  it("returns null when a count fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    expect(await getUnfinishedBouts("t1")).toBeNull();
  });
});
