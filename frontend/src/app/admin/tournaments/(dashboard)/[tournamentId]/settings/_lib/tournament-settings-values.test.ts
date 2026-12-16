import type { Tournament } from "@/features/tournament/types/tournament";

import { problemWith, updateFrom, valuesFrom } from "./tournament-settings-values";

// Built from local parts, so the expectations hold in any timezone the tests run in.
const START = new Date(2026, 3, 11, 21, 45).toISOString();

const TOURNAMENT: Tournament = {
  id: "t1",
  name: "Boutline Open",
  visibility: "public",
  code: "ABC123",
  status: "pending",
  created_by: "u1",
  start_time: START,
  city: "Boston",
  country: "US",
  venue: "Sherman Center",
  latitude: 42.3601,
  longitude: -71.0589,
  state_code: "MA",
  sanctioning_authority: "usfa",
  started_at: null,
  completed_at: null,
  created_at: "2026-10-06T12:00:00Z",
  updated_at: "2026-10-06T12:00:00Z",
  role: "admin",
};

describe("tournament settings values", () => {
  it("round-trips the start time as the local wall clock", () => {
    const values = valuesFrom(TOURNAMENT);

    expect(values.time).toBe("21:45");
    expect(values.date?.getDate()).toBe(11);
    expect(updateFrom(values).start_time).toBe(START);
  });

  it("sends blank location, venue and authority as empty strings, which clear them", () => {
    const values = { ...valuesFrom(TOURNAMENT), location: "  ", venue: "", authority: "" };

    expect(updateFrom(values)).toMatchObject({ city: "", venue: "", sanctioning_authority: "" });
  });

  it("fills missing optional fields with blanks", () => {
    const values = valuesFrom({
      ...TOURNAMENT,
      start_time: null,
      city: null,
      venue: null,
      sanctioning_authority: null,
    });

    expect(values).toEqual({ name: "Boutline Open", location: "", venue: "", authority: "", date: undefined, time: "" });
    expect(updateFrom(values)).toEqual({ name: "Boutline Open", city: "", venue: "", sanctioning_authority: "" });
  });

  it.each([
    { name: "a blank name", patch: { name: "  " }, problem: "Enter a tournament name" },
    { name: "a date without a time", patch: { time: "" }, problem: "Pick both a date and a time" },
    { name: "a time without a date", patch: { date: undefined }, problem: "Pick both a date and a time" },
    { name: "complete values", patch: {}, problem: undefined },
  ])("checks $name", ({ patch, problem }) => {
    expect(problemWith({ ...valuesFrom(TOURNAMENT), ...patch })).toBe(problem);
  });
});
