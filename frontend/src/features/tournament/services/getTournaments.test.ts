import { getTournaments } from "@/features/tournament/services/getTournaments";

describe("getTournaments", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it("requests the given page and returns the parsed body", async () => {
    const body = { data: [], total: 0, limit: 20, offset: 0 };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

    const result = await getTournaments(20, 0);

    expect(result).toEqual(body);
    const requestedUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(requestedUrl.pathname).toBe("/api/v1/tournaments");
    expect(requestedUrl.searchParams.get("limit")).toBe("20");
    expect(requestedUrl.searchParams.get("offset")).toBe("0");
  });

  it("forwards a query as the q param when given", async () => {
    const body = { data: [], total: 0, limit: 20, offset: 0 };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

    await getTournaments(20, 0, { query: "northwestern" });

    const requestedUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(requestedUrl.pathname).toBe("/api/v1/tournaments");
    expect(requestedUrl.searchParams.get("q")).toBe("northwestern");
  });

  it("omits the q param when no query is given", async () => {
    const body = { data: [], total: 0, limit: 20, offset: 0 };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

    await getTournaments(20, 0);

    const requestedUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(requestedUrl.searchParams.has("q")).toBe(false);
  });

  it("forwards a status filter when given", async () => {
    const body = { data: [], total: 0, limit: 20, offset: 0 };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

    await getTournaments(20, 0, { status: "active" });

    const requestedUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(requestedUrl.searchParams.get("status")).toBe("active");
  });

  it.each([
    {
      name: "club and country",
      filters: { club: "Allez Fencing", country: "CA" },
      expected: { club: "Allez Fencing", country: "CA" },
    },
    { name: "neither", filters: {}, expected: { club: null, country: null } },
  ])("sends the right club and country params for $name", async ({ filters, expected }) => {
    const body = { data: [], total: 0, limit: 20, offset: 0 };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

    await getTournaments(20, 0, filters);

    const { searchParams } = new URL(fetchMock.mock.calls[0][0] as string);
    expect(searchParams.get("club")).toBe(expected.club);
    expect(searchParams.get("country")).toBe(expected.country);
  });

  it.each([
    {
      name: "date with a time zone",
      filters: { date: "2026-10-23", timeZone: "America/New_York" },
      expected: {
        start_from: "2026-10-23T04:00:00.000Z",
        start_to: "2026-10-24T04:00:00.000Z",
        visibility: null,
      },
    },
    {
      name: "date without a time zone",
      filters: { date: "2026-10-23" },
      expected: {
        start_from: "2026-10-23T00:00:00.000Z",
        start_to: "2026-10-24T00:00:00.000Z",
        visibility: null,
      },
    },
    {
      name: "no date",
      filters: {},
      expected: { start_from: null, start_to: null, visibility: null },
    },
    {
      name: "public visibility",
      filters: { visibility: "public" as const },
      expected: { start_from: null, start_to: null, visibility: "public" },
    },
  ])("sends the right range and visibility params for $name", async ({ filters, expected }) => {
    const body = { data: [], total: 0, limit: 20, offset: 0 };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

    await getTournaments(20, 0, filters);

    const { searchParams } = new URL(fetchMock.mock.calls[0][0] as string);
    expect(searchParams.get("start_from")).toBe(expected.start_from);
    expect(searchParams.get("start_to")).toBe(expected.start_to);
    expect(searchParams.get("visibility")).toBe(expected.visibility);
  });

  it.each([
    {
      name: "mine and a token",
      filters: { mine: true },
      token: "abc",
      expected: { mine: "true", authorization: "Bearer abc" },
    },
    {
      name: "neither",
      filters: {},
      token: undefined,
      expected: { mine: null, authorization: undefined },
    },
  ])("sends the mine param and bearer header for $name", async ({ filters, token, expected }) => {
    const body = { data: [], total: 0, limit: 20, offset: 0 };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

    await getTournaments(20, 0, filters, token);

    const [url, init] = fetchMock.mock.calls[0];
    expect(new URL(url as string).searchParams.get("mine")).toBe(expected.mine);
    expect(init.headers?.Authorization).toBe(expected.authorization);
  });

  it("throws when the backend responds with an error status", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });

    await expect(getTournaments(20, 0)).rejects.toThrow("Request failed with status 500");
  });

  it.each([
    {
      name: "a state and a radius together",
      filters: { state: "MA", near: "42.3601,-71.0589", radiusMi: 25 },
      expected: { state: "MA", near: "42.3601,-71.0589", radius_mi: "25" },
    },
    {
      name: "a radius with no point, which the API would ignore anyway",
      filters: { radiusMi: 25 },
      expected: { state: null, near: null, radius_mi: "25" },
    },
    {
      name: "no location filters",
      filters: {},
      expected: { state: null, near: null, radius_mi: null },
    },
  ])("sends the right location params for $name", async ({ filters, expected }) => {
    const body = { data: [], total: 0, limit: 20, offset: 0 };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

    await getTournaments(20, 0, filters);

    const { searchParams } = new URL(fetchMock.mock.calls[0][0] as string);
    expect(searchParams.get("state")).toBe(expected.state);
    expect(searchParams.get("near")).toBe(expected.near);
    expect(searchParams.get("radius_mi")).toBe(expected.radius_mi);
  });

  // near_label is display only and must never reach the API, where it would 422.
  it("never sends near_label", async () => {
    const body = { data: [], total: 0, limit: 20, offset: 0 };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

    await getTournaments(20, 0, { near: "42.3601,-71.0589", radiusMi: 25 });

    const { searchParams } = new URL(fetchMock.mock.calls[0][0] as string);
    expect(searchParams.has("near_label")).toBe(false);
  });
});
