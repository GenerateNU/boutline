import {
  formatStartTime,
  groupByStartTime,
} from "@/features/tournament/lib/tournament-time-groups";
import { Tournament } from "@/features/tournament/types/tournament";

function tournament(id: string, name: string, startTime: string | null): Tournament {
  return {
    id,
    name,
    visibility: "public",
    code: "ABC123",
    status: "pending",
    created_by: "user-1",
    start_time: startTime,
    city: null,
    country: null,
    venue: null,
    latitude: null,
    longitude: null,
    locality: null,
    state_code: null,
    sanctioning_authority: null,
    started_at: null,
    completed_at: null,
    created_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-01T00:00:00Z",
    role: null,
  };
}

describe("groupByStartTime", () => {
  it.each([
    { name: "no tournaments", tournaments: [], want: [] },
    {
      name: "tournaments out of order",
      tournaments: [
        tournament("1", "Late Open", "2026-12-05T14:00:00Z"),
        tournament("2", "Morning Cup", "2026-12-05T09:00:00Z"),
      ],
      want: [
        { startTime: "2026-12-05T09:00:00Z", names: ["Morning Cup"] },
        { startTime: "2026-12-05T14:00:00Z", names: ["Late Open"] },
      ],
    },
    {
      name: "a shared start time, by name",
      tournaments: [
        tournament("1", "Zephyr Open", "2026-12-05T09:00:00Z"),
        tournament("2", "Acorn Cup", "2026-12-05T09:00:00.000Z"),
      ],
      want: [{ startTime: "2026-12-05T09:00:00.000Z", names: ["Acorn Cup", "Zephyr Open"] }],
    },
    {
      name: "an unscheduled tournament, last",
      tournaments: [
        tournament("1", "Undated Open", null),
        tournament("2", "Morning Cup", "2026-12-05T09:00:00Z"),
      ],
      want: [
        { startTime: "2026-12-05T09:00:00Z", names: ["Morning Cup"] },
        { startTime: null, names: ["Undated Open"] },
      ],
    },
  ])("groups $name", ({ tournaments, want }) => {
    const groups = groupByStartTime(tournaments).map((group) => ({
      startTime: group.startTime,
      names: group.tournaments.map(({ name }) => name),
    }));
    expect(groups).toEqual(want);
  });
});

describe("formatStartTime", () => {
  it.each([
    { name: "UTC by default", timeZone: undefined, want: "2:30 PM" },
    { name: "the picked zone", timeZone: "America/New_York", want: "9:30 AM" },
    { name: "UTC for an unknown zone", timeZone: "Not/AZone", want: "2:30 PM" },
  ])("formats in $name", ({ timeZone, want }) => {
    expect(formatStartTime("2026-12-05T14:30:00Z", timeZone)).toBe(want);
  });
});
