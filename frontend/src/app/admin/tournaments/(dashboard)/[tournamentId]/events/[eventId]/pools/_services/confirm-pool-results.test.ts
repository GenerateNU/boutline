import { apiPost } from "@/services/api-request";

import { confirmPoolResults } from "@/app/admin/tournaments/(dashboard)/[tournamentId]/events/[eventId]/pools/_services/confirm-pool-results";

jest.mock("../../../../../../../../../services/api-request", () => ({ apiPost: jest.fn() }));

const apiPostMock = jest.mocked(apiPost);

describe("confirmPoolResults", () => {
  beforeEach(() => {
    apiPostMock.mockReset();
  });

  it.each([
    { id: "s1", path: "/pool-stages/s1/confirm" },
    { id: "s 1", path: "/pool-stages/s%201/confirm" },
  ])("posts once to $path for stage $id and returns the stage", async ({ id, path }) => {
    const stage = { id, status: "ended" };
    apiPostMock.mockResolvedValue(stage);

    await expect(confirmPoolResults(id)).resolves.toBe(stage);
    expect(apiPostMock.mock.calls.map(([requestPath]) => requestPath)).toEqual([path]);
  });

  it("propagates a refusal", async () => {
    apiPostMock.mockRejectedValue(new Error("every bout must end before the pool stage can end"));

    await expect(confirmPoolResults("s1")).rejects.toThrow("every bout must end");
  });
});
