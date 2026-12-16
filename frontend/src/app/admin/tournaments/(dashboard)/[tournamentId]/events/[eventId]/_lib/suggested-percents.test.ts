import { advancingCount } from "./advancing-count";
import { suggestedPercents } from "./suggested-percents";

describe("suggestedPercents", () => {
  it.each([
    { name: "nothing under 4 fencers", fencers: 3, want: [] },
    { name: "every bracket a field fills", fencers: 4, want: [{ size: 4, percent: 100 }] },
    {
      name: "rounded-down percents for an odd field",
      fencers: 24,
      want: [
        { size: 4, percent: 16 },
        { size: 8, percent: 33 },
        { size: 16, percent: 66 },
      ],
    },
    {
      name: "all five brackets",
      fencers: 64,
      want: [
        { size: 4, percent: 6 },
        { size: 8, percent: 12 },
        { size: 16, percent: 25 },
        { size: 32, percent: 50 },
        { size: 64, percent: 100 },
      ],
    },
  ])("suggests $name", ({ fencers, want }) => {
    expect(suggestedPercents(fencers)).toEqual(want);
  });

  it.each([5, 12, 24, 37, 64, 100])("fills each bracket exactly from %i untied fencers", (fencers) => {
    const places = Array.from({ length: fencers }, (_, index) => index + 1);

    suggestedPercents(fencers).forEach(({ size, percent }) => expect(advancingCount(places, percent)).toBe(size));
  });
});
