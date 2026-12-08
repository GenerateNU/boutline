import {
  joinLocalStartTime,
  joinUtcStartTime,
  splitLocalStartTime,
  splitUtcStartTime,
} from "./start-time-fields";

describe("start time fields", () => {
  it.each([
    { name: "a morning start", startTime: "2026-10-19T08:00:00.000Z", time: "08:00" },
    { name: "a late-evening start keeps its UTC day", startTime: "2026-10-19T23:45:00.000Z", time: "23:45" },
  ])("round-trips $name on the UTC clock", ({ startTime, time }) => {
    const fields = splitUtcStartTime(startTime);

    expect(fields.time).toBe(time);
    expect(fields.date?.getDate()).toBe(19);
    expect(joinUtcStartTime(fields.date!, fields.time)).toBe(startTime);
  });

  it("round-trips a start on the local clock", () => {
    const startTime = new Date(2026, 3, 11, 21, 45).toISOString();
    const fields = splitLocalStartTime(startTime);

    expect(fields.time).toBe("21:45");
    expect(fields.date?.getDate()).toBe(11);
    expect(joinLocalStartTime(fields.date!, fields.time)).toBe(startTime);
  });

  it.each([
    { name: "UTC", split: splitUtcStartTime },
    { name: "local", split: splitLocalStartTime },
  ])("leaves both $name fields empty without a start time", ({ split }) => {
    expect(split(null)).toEqual({ date: undefined, time: "" });
  });
});
