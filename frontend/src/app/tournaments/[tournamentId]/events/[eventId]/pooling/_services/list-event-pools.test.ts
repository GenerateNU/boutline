import { apiRequest } from "@/services/api-request";

import { QueryParams } from "@/services/query-params";

import { listEventPools } from "./list-event-pools";

type ListArgs = [QueryParams, number, number, string[]?];

jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

describe("listEventPools", () => {
  it.each([
    {
      case: "a page of the query",
      args: [{ event_id: "e", q: "maya", sort: "strip" }, 12, 24] as ListArgs,
      path: "/pool-sheets?event_id=e&q=maya&sort=strip&limit=12&offset=24",
    },
    {
      case: "chosen pools",
      args: [{ event_id: "e" }, 2, 0, ["a", "b"]] as ListArgs,
      path: "/pool-sheets?event_id=e&ids=a%2Cb&limit=2&offset=0",
    },
  ])("requests $case", async ({ args, path }) => {
    const list = { data: [], total: 0, limit: 0, offset: 0, options: { pool_numbers: [], fencers: [], clubs: [] } };
    jest.mocked(apiRequest).mockResolvedValue(list);

    await expect(listEventPools(...args)).resolves.toBe(list);

    expect(apiRequest).toHaveBeenCalledWith(path);
  });
});
