import { tournamentLocation, tournamentRegion } from "@/features/tournament/lib/tournament-location";
import type { Tournament } from "@/features/tournament/types/tournament";

function tournament(overrides: Partial<Tournament>): Tournament {
  return {
    id: "t1",
    name: "Northeastern Open",
    visibility: "public",
    code: "ABC123",
    status: "active",
    created_by: "u1",
    start_time: null,
    city: null,
    country: null,
    venue: null,
    latitude: null,
    longitude: null,
    state_code: null,
    sanctioning_authority: null,
    started_at: null,
    completed_at: null,
    created_at: "2026-10-06T00:00:00Z",
    updated_at: "2026-10-06T00:00:00Z",
    role: null,
    ...overrides,
  };
}

describe("tournamentLocation", () => {
  it.each([
    {
      name: "a city with a state combines them",
      row: { city: "Boston", state_code: "MA" },
      want: "Boston, MA",
    },
    {
      name: "a city with no state stands alone",
      row: { city: "Toronto", state_code: null },
      want: "Toronto",
    },
    {
      name: "a tournament with no location at all renders nothing",
      row: {},
      want: "",
    },
    {
      name: "a state with no place renders nothing, since a state alone is not a location",
      row: { state_code: "MA" },
      want: "",
    },
  ])("$name", ({ row, want }) => {
    expect(tournamentLocation(tournament(row))).toBe(want);
  });
});

describe("tournamentRegion", () => {
  it.each([
    { name: "spells a state out", row: { state_code: "MA" }, want: "Massachusetts" },
    { name: "is empty without one", row: {}, want: "" },
  ])("$name", ({ row, want }) => {
    expect(tournamentRegion(tournament(row))).toBe(want);
  });
});
