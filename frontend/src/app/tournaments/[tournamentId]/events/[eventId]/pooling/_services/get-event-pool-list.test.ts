import { serverRequest } from "@/services/server-request";

import { getEventPoolList } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_services/get-event-pool-list";

jest.mock("../../../../../../../services/server-request", () => ({ serverRequest: jest.fn() }));

describe("getEventPoolList", () => {
  it("asks for all of the event's pools with no query", async () => {
    const list = { data: [], total: 0, limit: 100, offset: 0, options: { pool_numbers: [], fencers: [], clubs: [] } };
    jest.mocked(serverRequest).mockResolvedValue(list);

    await expect(getEventPoolList("e1")).resolves.toEqual(list);

    expect(serverRequest).toHaveBeenCalledWith("/pool-sheets", {
      params: { event_id: "e1", limit: 100, offset: 0 },
    });
  });
});
