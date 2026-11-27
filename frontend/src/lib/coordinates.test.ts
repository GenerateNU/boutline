import { formatPoint } from "@/lib/coordinates";

describe("formatPoint", () => {
  it.each([
    [42.3601, -71.0589, "42.3601,-71.0589"],
    [42.36011111, -71.05891111, "42.3601,-71.0589"],
    [42, -71, "42.0000,-71.0000"],
    [0, 0, "0.0000,0.0000"],
    [-33.8688, 151.2093, "-33.8688,151.2093"],
  ])("formats %p, %p as %p", (latitude, longitude, expected) => {
    expect(formatPoint(latitude, longitude)).toBe(expected);
  });
});
