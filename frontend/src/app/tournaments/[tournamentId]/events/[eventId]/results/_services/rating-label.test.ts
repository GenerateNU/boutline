import { ratingLabel } from "./rating-label";

describe("ratingLabel", () => {
  it.each([
    { rating: "A", year: 26, want: "A26" },
    { rating: "B", year: 5, want: "B05" },
    { rating: "C", year: null, want: "C" },
    { rating: "U", year: 26, want: "U" },
  ])("labels rating $rating with year $year as $want", ({ rating, year, want }) => {
    expect(ratingLabel(rating, year)).toBe(want);
  });
});
