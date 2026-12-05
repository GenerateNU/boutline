import { apiPost } from "@/services/api-request";

import { confirmPoolResults } from "./confirm-pool-results";

jest.mock("../../../../../../../../../services/api-request", () => ({ apiPost: jest.fn() }));

const apiPostMock = jest.mocked(apiPost);
const AT = "2026-12-04T10:00:00Z";

describe("confirmPoolResults", () => {
  beforeEach(() => {
    apiPostMock.mockReset();
    apiPostMock.mockResolvedValue({});
  });

  const cases = [
    {
      name: "only ends the stage when every pool has ended",
      status: "active" as const,
      pools: [{ id: "p1", started_at: AT, completed_at: AT }],
      paths: ["/pool-stages/s1/end"],
    },
    {
      name: "ends an open pool before the stage",
      status: "active" as const,
      pools: [
        { id: "p1", started_at: AT, completed_at: null },
        { id: "p2", started_at: AT, completed_at: AT },
      ],
      paths: ["/pools/p1/end", "/pool-stages/s1/end"],
    },
    {
      name: "starts whatever never started before ending it",
      status: "upcoming" as const,
      pools: [{ id: "p1", started_at: null, completed_at: null }],
      paths: ["/pool-stages/s1/start", "/pools/p1/start", "/pools/p1/end", "/pool-stages/s1/end"],
    },
  ];

  it.each(cases)("$name", async ({ status, pools, paths }) => {
    await confirmPoolResults({ id: "s1", status }, pools);

    expect(apiPostMock.mock.calls.map(([path]) => path)).toEqual(paths);
  });

  it("leaves the stage open when a pool fails to end", async () => {
    apiPostMock.mockRejectedValueOnce(new Error("every bout in the pool must end before the pool can end"));

    await expect(
      confirmPoolResults({ id: "s1", status: "active" }, [{ id: "p1", started_at: AT, completed_at: null }]),
    ).rejects.toThrow("every bout in the pool must end");
    expect(apiPostMock.mock.calls.map(([path]) => path)).toEqual(["/pools/p1/end"]);
  });

  it("fails only once every other pool has finished its transition", async () => {
    let finishP2 = () => {};
    apiPostMock.mockImplementation((path) =>
      path === "/pools/p1/end"
        ? Promise.reject(new Error("every bout in the pool must end before the pool can end"))
        : new Promise((resolve) => {
            finishP2 = () => resolve({});
          }),
    );
    let failed = false;

    const confirming = confirmPoolResults({ id: "s1", status: "active" }, [
      { id: "p1", started_at: AT, completed_at: null },
      { id: "p2", started_at: AT, completed_at: null },
    ]).catch((error: unknown) => {
      failed = true;
      throw error;
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(failed).toBe(false);

    finishP2();
    await expect(confirming).rejects.toThrow("every bout in the pool must end");
    expect(apiPostMock.mock.calls.map(([path]) => path)).toEqual(["/pools/p1/end", "/pools/p2/end"]);
  });
});
