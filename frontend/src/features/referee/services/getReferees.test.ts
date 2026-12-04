import { getReferees } from "@/features/referee/services/getReferees";

describe("getReferees", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it.each([
    {
      name: "without a search",
      limit: 20,
      offset: 0,
      filters: undefined,
      expected: "/api/v1/tournaments/t-1/users?role=referee&limit=20&offset=0",
    },
    {
      name: "with a search",
      limit: 10,
      offset: 30,
      filters: { query: "ana" },
      expected: "/api/v1/tournaments/t-1/users?role=referee&limit=10&offset=30&q=ana",
    },
    {
      name: "with an email and a pool",
      limit: 20,
      offset: 0,
      filters: { email: "sam@", pool: "p-1" },
      expected: "/api/v1/tournaments/t-1/users?role=referee&limit=20&offset=0&email=sam%40&pool=p-1",
    },
    {
      name: "with a status, event, pool and bout",
      limit: 20,
      offset: 0,
      filters: { status: "scheduled" as const, event: "e-1", pool: "p-1", bout: "b-1" },
      expected:
        "/api/v1/tournaments/t-1/users?role=referee&limit=20&offset=0&status=scheduled&event=e-1&pool=p-1&bout=b-1",
    },
    {
      name: "leaving out unset filters",
      limit: 20,
      offset: 0,
      filters: { status: "available" as const, event: undefined, bout: undefined },
      expected: "/api/v1/tournaments/t-1/users?role=referee&limit=20&offset=0&status=available",
    },
  ])("builds the URL $name", async ({ limit, offset, filters, expected }) => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [], total: 0, limit: 20, offset: 0 }),
    });

    await getReferees("t-1", limit, offset, filters);

    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.pathname + url.search).toBe(expected);
  });

  it.each([
    { name: "a token", token: "abc", authorization: "Bearer abc" },
    { name: "no token", token: undefined, authorization: undefined },
  ])("sends the bearer header for $name", async ({ token, authorization }) => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [], total: 0, limit: 20, offset: 0 }),
    });

    await getReferees("t-1", 20, 0, {}, token);

    expect(fetchMock.mock.calls[0][1].headers?.Authorization).toBe(authorization);
  });

  it("throws when the backend responds with an error status", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });

    await expect(getReferees("t-1", 20, 0)).rejects.toThrow("Request failed with status 500");
  });
});
