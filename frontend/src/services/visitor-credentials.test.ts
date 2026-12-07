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
    toString: () => entries.map(({ name, value }) => `${name}=${value}`).join("; "),
  };
}

describe("visitorCredentials", () => {
  const cases: { name: string; jar: Record<string, string>; headers: Record<string, string> }[] = [
    { name: "sends nothing without cookies", jar: {}, headers: {} },
    {
      name: "forwards only the cookie header when just an unlock cookie is set",
      jar: { boutline_unlocked_tournaments: "t1" },
      headers: { Cookie: "boutline_unlocked_tournaments=t1" },
    },
    {
      name: "sends the bearer token and the cookie header with a session",
      jar: { boutline_session: "tok", boutline_unlocked_tournaments: "t1" },
      headers: {
        Authorization: "Bearer tok",
        Cookie: "boutline_session=tok; boutline_unlocked_tournaments=t1",
      },
    },
  ];

  it.each(cases)("$name", async ({ jar, headers }) => {
    jest.mocked(cookies).mockResolvedValue(cookieStore(jar) as never);

    await expect(visitorCredentials()).resolves.toEqual(headers);
  });
});
