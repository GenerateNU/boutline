import { apiRequest } from "@/services/api-request";

import { listEventPools } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_services/list-event-pools";

jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const OPTIONS = { pool_numbers: [1], fencers: ["Maya Chen"], clubs: ["Ace"] };

describe("listEventPools", () => {
  it("requests every pool of the query in one go", async () => {
    const list = { data: [], total: 0, limit: 100, offset: 0, options: OPTIONS };
    jest.mocked(apiRequest).mockResolvedValue(list);

    await expect(listEventPools({ event_id: "e", q: "maya", sort: "strip" })).resolves.toEqual(list);

    expect(apiRequest).toHaveBeenCalledWith("/pool-sheets?event_id=e&q=maya&sort=strip&limit=100&offset=0", {
      signal: undefined,
    });
  });

  it("loads the pools past the first 100 and keeps the first page's options", async () => {
    jest.mocked(apiRequest).mockImplementation(async (path) =>
      path.endsWith("offset=0")
        ? { data: [{ id: "p1" }], total: 101, limit: 100, offset: 0, options: OPTIONS }
        : { data: [{ id: "p101" }], total: 101, limit: 100, offset: 100, options: { pool_numbers: [], fencers: [], clubs: [] } },
    );

    const list = await listEventPools({ event_id: "e" });

    expect(list.data.map((pool) => pool.id)).toEqual(["p1", "p101"]);
    expect(list.options).toEqual(OPTIONS);
  });
});
