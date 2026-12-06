import { apiRequest } from "@/services/api-request";

import { listEventPools } from "./list-event-pools";

jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

describe("listEventPools", () => {
  it("requests every pool of the query in one go", async () => {
    const list = { data: [], total: 0, limit: 0, offset: 0, options: { pool_numbers: [], fencers: [], clubs: [] } };
    jest.mocked(apiRequest).mockResolvedValue(list);

    await expect(listEventPools({ event_id: "e", q: "maya", sort: "strip" })).resolves.toBe(list);

    expect(apiRequest).toHaveBeenCalledWith("/pool-sheets?event_id=e&q=maya&sort=strip&limit=100&offset=0");
  });
});
