import { ApiError } from "@/services/api-request";
import { optionalRequest } from "@/services/optional-request";

describe("optionalRequest", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    {
      name: "resolves a value",
      request: () => Promise.resolve("ok"),
      expected: "ok",
    },
    {
      name: "resolves null",
      request: () => Promise.resolve(null),
      expected: null,
    },
    {
      name: "rejects with ApiError 500",
      request: () => Promise.reject(new ApiError("boom", 500)),
      expected: null,
    },
    {
      name: "rejects with TypeError",
      request: () => Promise.reject(new TypeError("fetch failed")),
      expected: null,
    },
  ])("$name", async ({ request, expected }) => {
    expect(await optionalRequest(request())).toBe(expected);
  });
});
