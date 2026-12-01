import { apiRatingYear, fullRatingYear, isRatingYear } from "./rating-year";

describe("isRatingYear", () => {
  it.each([
    { value: "2024", want: true },
    { value: "24", want: false },
    { value: "1999", want: false },
    { value: String(new Date().getFullYear() + 1), want: false },
    { value: "", want: false },
  ])("$value is $want", ({ value, want }) => {
    expect(isRatingYear(value)).toBe(want);
  });
});

describe("rating year conversion", () => {
  it.each([
    { stored: 24, full: "2024" },
    { stored: 5, full: "2005" },
  ])("$stored round-trips through $full", ({ stored, full }) => {
    expect(fullRatingYear(stored)).toBe(full);
    expect(apiRatingYear(full)).toBe(stored);
  });

  it("shows no year when none is stored", () => {
    expect(fullRatingYear(null)).toBe("");
  });
});
