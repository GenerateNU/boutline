import { getCompetitorsByIds } from "./get-competitors-by-ids";

function respondWith(data: { id: string }[]) {
  global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ data, total: data.length }) })) as jest.Mock;
}

describe("getCompetitorsByIds", () => {
  it("makes one request and returns the competitors in the order asked for", async () => {
    respondWith([{ id: "b" }, { id: "a" }]);

    expect(await getCompetitorsByIds(["a", "b"])).toEqual([{ id: "a" }, { id: "b" }]);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe("/api/v1/competitors?ids=a,b&limit=2");
  });

  it("fails when a competitor is missing", async () => {
    respondWith([{ id: "a" }]);

    await expect(getCompetitorsByIds(["a", "b"])).rejects.toMatchObject({ status: 404 });
  });
});
