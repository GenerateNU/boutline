import { cookies } from "next/headers";

jest.unmock("./visitor-credentials");
jest.mock("next/headers", () => ({ cookies: jest.fn() }));

const { visitorCredentials } = jest.requireActual<typeof import("./visitor-credentials")>(
  "./visitor-credentials",
);

function cookieStore(jar: Record<string, string>) {
  const entries = Object.entries(jar).map(([name, value]) => ({ name, value }));
  return {
    get: (name: string) => entries.find((cookie) => cookie.name === name),
    getAll: () => entries,
  };
}

describe("visitorCredentials", () => {
  const cases: { name: string; jar: Record<string, string>; headers: Record<string, string> }[] = [
    { name: "sends nothing without cookies", jar: {}, headers: {} },
    { name: "sends nothing with only unrelated cookies", jar: { theme: "dark", _ga: "x" }, headers: {} },
    {
      name: "forwards an unlock cookie alone as the cookie header",
      jar: { boutline_unlocked_code_abc: "t1" },
      headers: { Cookie: "boutline_unlocked_code_abc=t1" },
    },
    {
      name: "forwards only the session and unlock cookies, with the bearer token",
      jar: { theme: "dark", boutline_session: "tok", boutline_unlocked_code_abc: "t 1" },
      headers: {
        Authorization: "Bearer tok",
        Cookie: "boutline_session=tok; boutline_unlocked_code_abc=t%201",
      },
    },
  ];

  it.each(cases)("$name", async ({ jar, headers }) => {
    jest.mocked(cookies).mockResolvedValue(cookieStore(jar) as never);

    await expect(visitorCredentials()).resolves.toEqual(headers);
  });

  it("sends nothing outside a request scope", async () => {
    jest.mocked(cookies).mockRejectedValue(new Error("`cookies` was called outside a request scope"));

    await expect(visitorCredentials()).resolves.toEqual({});
  });

  it("rethrows Next's internal dynamic-usage signal", async () => {
    const signal = Object.assign(new Error("dynamic"), { digest: "DYNAMIC_SERVER_USAGE" });
    jest.mocked(cookies).mockRejectedValue(signal);

    await expect(visitorCredentials()).rejects.toBe(signal);
  });
});
