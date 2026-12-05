import { serverRequest } from "@/services/server-request";

import { getEventPoolPage } from "./get-event-pool-page";

jest.mock("../../../../../../../services/server-request", () => ({ serverRequest: jest.fn() }));

describe("getEventPoolPage", () => {
  it("asks for the event's first page with no query", async () => {
    const list = { data: [], total: 0, limit: 12, offset: 0, options: { pool_numbers: [], fencers: [], clubs: [] } };
    jest.mocked(serverRequest).mockResolvedValue(list);

    await expect(getEventPoolPage("e1")).resolves.toBe(list);

    expect(serverRequest).toHaveBeenCalledWith("/pool-sheets", {
      params: { event_id: "e1", limit: 12, offset: 0 },
    });
  });
});
