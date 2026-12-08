import { apiRequest } from "@/services/api-request";

import { listPoolStageResults } from "./list-pool-stage-results";

jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

describe("listPoolStageResults", () => {
  it.each([
    { name: "no query", params: {}, want: "" },
    {
      name: "a search and filters",
      params: { q: "chen", status: "advanced", pool: 2 },
      want: "q=chen&status=advanced&pool=2",
    },
  ])("requests the event's results with $name", async ({ params, want }) => {
    const list = { data: [], options: { statuses: [], pool_numbers: [] } };
    jest.mocked(apiRequest).mockResolvedValue(list);

    await expect(listPoolStageResults("e 1", params)).resolves.toBe(list);

    expect(apiRequest).toHaveBeenCalledWith(`/events/e%201/pool-stage-results?${want}`, { signal: undefined });
  });
});
