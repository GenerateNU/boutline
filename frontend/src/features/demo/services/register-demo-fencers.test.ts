import { registerDemoFencers } from "@/features/demo/services/register-demo-fencers";
import { apiRequest } from "@/services/api-request";

jest.mock("../../../services/api-request");

const mockApiRequest = jest.mocked(apiRequest);

interface Sent {
  tournamentId: string;
  competitors: { eventId: string; memberNumber: string }[];
  ids: string[];
  checkedIn: boolean;
}

describe("registerDemoFencers", () => {
  beforeEach(() => {
    mockApiRequest.mockReset();
    mockApiRequest.mockImplementation(async (path: string, init?: RequestInit) => {
      const body: Sent = init?.body ? JSON.parse(init.body as string) : undefined;
      if (path.startsWith("/events")) {
        return { data: [{ id: "e1" }, { id: "e2" }], total: 2 };
      }
      if (path === "/competitors/batch-create") {
        const created = body.competitors.map(({ eventId, memberNumber }) => ({
          id: `${eventId}-${memberNumber}`,
          eventId,
          memberNumber,
        }));
        return { created, failed: [] };
      }
      return { succeeded: body.ids, failed: [] };
    });
  });

  it("registers every fencer in every event and checks in 20 of 24 per event", async () => {
    const result = await registerDemoFencers("t1");

    expect(result).toEqual({ registered: 48, failed: 0, checkedIn: 40, checkInFailed: false });
    const [eventsPath] = mockApiRequest.mock.calls[0];
    expect(eventsPath).toBe("/events?tournament_id=t1&limit=100");
    const create = JSON.parse(mockApiRequest.mock.calls[1][1]?.body as string) as Sent;
    expect(create.tournamentId).toBe("t1");
    expect(create.competitors.filter((c) => c.eventId === "e2")).toHaveLength(24);
    const [checkInPath, checkInInit] = mockApiRequest.mock.calls[2];
    const checkIn = JSON.parse(checkInInit?.body as string) as Sent;
    expect(checkInPath).toBe("/competitors/batch-check-in");
    expect(checkIn.checkedIn).toBe(true);
    expect(checkIn.ids.filter((id) => id.startsWith("e1-"))).toHaveLength(20);
    expect(checkIn.ids).toContain("e1-100300001");
    expect(checkIn.ids).not.toContain("e1-100300024");
  });

  it("keeps the registered count when check-in fails", async () => {
    const respond = mockApiRequest.getMockImplementation();
    mockApiRequest.mockImplementation(async (path: string, init?: RequestInit) => {
      if (path === "/competitors/batch-check-in") {
        throw new Error("check-in down");
      }
      return respond?.(path, init);
    });

    const result = await registerDemoFencers("t1");

    expect(result).toEqual({ registered: 48, failed: 0, checkedIn: 0, checkInFailed: true });
  });
});
