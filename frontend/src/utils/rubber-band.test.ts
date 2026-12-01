import { rubberBand } from "@/utils/rubber-band";

describe("rubberBand", () => {
  it.each([
    { distance: 0, want: 0 },
    { distance: 100, want: 46.48 },
    { distance: -100, want: -46.48 },
    { distance: 300, want: 106.45 },
    { distance: 3000, want: 253.85 },
  ])("stretches a $distance px drag over a 300px page to $want px", ({ distance, want }) => {
    expect(rubberBand(distance, 300)).toBeCloseTo(want, 2);
  });

  it("never reaches the full page", () => {
    expect(rubberBand(1e9, 300)).toBeLessThan(300);
  });
});
