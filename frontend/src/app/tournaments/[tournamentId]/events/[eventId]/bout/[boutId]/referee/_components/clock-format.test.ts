import { formatClock, parseClock } from "./clock-format";

describe("formatClock", () => {
  it.each([
    { ms: 180_000, text: "3:00" },
    { ms: 65_000, text: "1:05" },
    { ms: 400, text: "0:01" },
    { ms: 0, text: "0:00" },
  ])("shows $ms ms as $text", ({ ms, text }) => {
    expect(formatClock(ms)).toBe(text);
  });
});

describe("parseClock", () => {
  it.each([
    { text: "2:30", ms: 150_000 },
    { text: "0:05", ms: 5_000 },
    { text: " 1:00 ", ms: 60_000 },
    { text: "90", ms: 90_000 },
    { text: "0", ms: 0 },
    { text: "1:60", ms: null },
    { text: "1:5", ms: null },
    { text: "-10", ms: null },
    { text: "abc", ms: null },
    { text: "", ms: null },
  ])("reads $text as $ms", ({ text, ms }) => {
    expect(parseClock(text)).toBe(ms);
  });
});
