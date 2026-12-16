import { ApiError } from "@/services/api-request";
import { nullOnStatus } from "@/services/null-on-status";

describe("nullOnStatus", () => {
  const cases = [
    { name: "a listed status", status: 404, statuses: [404, 422], resolves: null },
    { name: "another listed status", status: 422, statuses: [404, 422], resolves: null },
    { name: "an unlisted status", status: 500, statuses: [404, 422], rejects: true },
  ];

  it.each(cases)("handles $name", async ({ status, statuses, resolves, rejects }) => {
    const request = () => Promise.reject(new ApiError("nope", status));

    if (rejects) {
      await expect(nullOnStatus(request, statuses)).rejects.toMatchObject({ status });
    } else {
      await expect(nullOnStatus(request, statuses)).resolves.toBe(resolves);
    }
  });

  it("returns the response when the request succeeds", async () => {
    await expect(nullOnStatus(async () => "ok", [404])).resolves.toBe("ok");
  });

  it("rethrows errors that are not ApiErrors", async () => {
    const boom = new Error("network");

    await expect(nullOnStatus(() => Promise.reject(boom), [404])).rejects.toBe(boom);
  });
});
