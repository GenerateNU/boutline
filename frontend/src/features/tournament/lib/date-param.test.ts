import { formatDateLabel, formatDateParam, parseDateParam } from "@/features/tournament/lib/date-param";

describe("parseDateParam", () => {
  it.each([
    { name: "a valid day", value: "2026-10-05", want: "2026-10-05" },
    { name: "a missing value", value: undefined, want: undefined },
    { name: "an empty string", value: "", want: undefined },
    { name: "a malformed value", value: "not-a-date", want: undefined },
    { name: "an impossible day", value: "2026-02-31", want: undefined },
  ])("returns $want for $name", ({ value, want }) => {
    const date = parseDateParam(value);
    expect(date && formatDateParam(date)).toBe(want);
  });
});

describe("formatDateLabel", () => {
  it.each([
    { name: "a short label", value: "2026-12-05", pattern: "MMM d", want: "Dec 5" },
    { name: "a long label", value: "2026-12-05", pattern: "EEEE, MMMM d", want: "Saturday, December 5" },
    { name: "an invalid day", value: "2026-02-31", pattern: "MMM d", want: undefined },
  ])("formats $name", ({ value, pattern, want }) => {
    expect(formatDateLabel(value, pattern)).toBe(want);
  });
});
