import { clientIPHeaders } from "@/services/client-ip";

describe("clientIPHeaders", () => {
  afterEach(() => {
    delete process.env.PROXY_SHARED_SECRET;
  });

  it.each<{ name: string; secret?: string; incoming: Record<string, string>; want: Record<string, string> }>([
    {
      name: "prefers x-real-ip",
      secret: "shared",
      incoming: { "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" },
      want: { "x-boutline-client-ip": "203.0.113.7", "x-boutline-proxy-secret": "shared" },
    },
    {
      name: "falls back to the first x-forwarded-for address",
      secret: "shared",
      incoming: { "x-forwarded-for": "198.51.100.1, 10.0.0.1" },
      want: { "x-boutline-client-ip": "198.51.100.1", "x-boutline-proxy-secret": "shared" },
    },
    { name: "sends nothing without an address", secret: "shared", incoming: {}, want: {} },
    { name: "sends nothing without a secret", secret: undefined, incoming: { "x-real-ip": "203.0.113.7" }, want: {} },
  ])("$name", ({ secret, incoming, want }) => {
    if (secret) {
      process.env.PROXY_SHARED_SECRET = secret;
    }

    expect(clientIPHeaders(new Headers(incoming))).toEqual(want);
  });
});
