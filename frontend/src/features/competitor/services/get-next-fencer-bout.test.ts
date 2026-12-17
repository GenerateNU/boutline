import { getNextFencerBout } from "./get-next-fencer-bout";

const BOUTS = [
  { id: "b-1", status: "ended", pool_id: "p-1", pool_number: 1, round_size: null, location: "Strip 1" },
  { id: "b-2", status: "upcoming", pool_id: "p-1", pool_number: 1, round_size: null, location: "Strip 4" },
  { id: "b-3", status: "active", pool_id: null, pool_number: null, round_size: 16, location: null },
];

function respondWith(data: unknown[]) {
  global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ data }) })) as jest.Mock;
}

describe("getNextFencerBout", () => {
  it.each([
    { name: "the first upcoming bout with its strip", bouts: BOUTS.slice(0, 2), id: "b-2", strip: "Strip 4" },
    { name: "the active bout over an earlier upcoming one", bouts: BOUTS.slice(1), id: "b-3", strip: null },
  ])("returns $name from a single request", async ({ bouts, id, strip }) => {
    respondWith(bouts);

    expect(await getNextFencerBout("c-1")).toMatchObject({ id, strip });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("returns null once the fencer has no bout left", async () => {
    respondWith(BOUTS.slice(0, 1));

    expect(await getNextFencerBout("c-1")).toBeNull();
  });
});
