/**
 * @jest-environment node
 */
import {
  REFRESH_WITHIN_MS,
  needsRefresh,
  refreshSessionToken,
  tokenExpiresAt,
} from "@/features/auth/services/session-refresh";

const NOW = Date.parse("2026-12-16T12:00:00Z");

// A JWT-shaped token; only the payload matters here.
function tokenExpiringAt(ms: number) {
  const payload = Buffer.from(JSON.stringify({ sub: "u1", exp: ms / 1000 })).toString("base64url");
  return `header.${payload}.signature`;
}

describe("tokenExpiresAt", () => {
  it.each([
    { name: "reads exp in milliseconds", token: tokenExpiringAt(NOW), want: NOW },
    { name: "is null for a token with no payload", token: "garbage", want: null },
    { name: "is null for a payload that isn't JSON", token: "a.%%%.c", want: null },
    { name: "is null without exp", token: `a.${Buffer.from("{}").toString("base64url")}.c`, want: null },
  ])("$name", ({ token, want }) => {
    expect(tokenExpiresAt(token)).toBe(want);
  });
});

describe("needsRefresh", () => {
  it.each([
    { name: "a fresh token", expiresIn: 23 * 60 * 60 * 1000, want: false },
    { name: "a token just outside the window", expiresIn: REFRESH_WITHIN_MS + 1000, want: false },
    { name: "a token inside its last hours", expiresIn: REFRESH_WITHIN_MS - 1000, want: true },
    { name: "an expired token, which the backend would refuse", expiresIn: -1000, want: false },
  ])("$name: $want", ({ expiresIn, want }) => {
    expect(needsRefresh(tokenExpiringAt(NOW + expiresIn), NOW)).toBe(want);
  });

  it("leaves an unreadable token alone", () => {
    expect(needsRefresh("abc", NOW)).toBe(false);
  });
});

describe("refreshSessionToken", () => {
  const originalFetch = global.fetch;
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it("asks the backend with the current token and returns the fresh one", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ token: "fresh", user: {} }), { status: 200 }));

    await expect(refreshSessionToken("old")).resolves.toBe("fresh");
    const [url, init] = fetchMock.mock.calls[0];
    expect(new URL(url).pathname).toBe("/api/v1/auth/refresh");
    expect(init).toMatchObject({ method: "POST", headers: { Authorization: "Bearer old" } });
  });

  it.each([
    { name: "a revoked token", reply: () => fetchMock.mockResolvedValue(new Response("{}", { status: 401 })) },
    { name: "an unreachable backend", reply: () => fetchMock.mockRejectedValue(new TypeError("fetch failed")) },
    { name: "a reply without a token", reply: () => fetchMock.mockResolvedValue(new Response("{}", { status: 200 })) },
  ])("returns null for $name", async ({ reply }) => {
    reply();

    await expect(refreshSessionToken("old")).resolves.toBeNull();
  });
});
