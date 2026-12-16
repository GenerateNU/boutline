import { formatUpdatedAgo } from "@/lib/updated-ago";

describe("formatUpdatedAgo", () => {
  it.each([
    [0, "Updated just now"],
    [4999, "Updated just now"],
    [5000, "Updated 5s ago"],
    [14999, "Updated 10s ago"],
    [59999, "Updated 55s ago"],
    [60000, "Updated 1 min ago"],
    [125000, "Updated 2 min ago"],
  ])("reads %i ms as %s", (elapsed, expected) => {
    expect(formatUpdatedAgo(elapsed)).toBe(expected);
  });
});
