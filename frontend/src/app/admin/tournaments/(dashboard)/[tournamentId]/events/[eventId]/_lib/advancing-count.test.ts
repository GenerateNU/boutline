import { advancingCount } from "./advancing-count";

describe("advancingCount", () => {
  it.each([
    { name: "everyone at 100%", places: [1, 2, 3, 4], percent: 100, want: 4 },
    { name: "the quota rounded up", places: [1, 2, 3, 4, 5, 6, 7, 8], percent: 60, want: 5 },
    { name: "everyone tied at the cut line", places: [1, 2, 2, 2, 5, 6], percent: 30, want: 4 },
    { name: "at least one fencer at 1%", places: [1, 2, 3], percent: 1, want: 1 },
    { name: "nobody from an empty ranking", places: [], percent: 50, want: 0 },
  ])("counts $name", ({ places, percent, want }) => {
    expect(advancingCount(places, percent)).toBe(want);
  });
});
