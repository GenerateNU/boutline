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
    venue: null,
    latitude: null,
    longitude: null,
    locality: null,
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
      name: "the organiser's label wins over the geocoder's",
      row: { city: "Boston", locality: "Roxbury Crossing", state_code: "MA" },
      want: "Boston, MA",
    },
    {
      name: "the geocoder's locality is the fallback when there is no label",
      row: { city: null, locality: "Roxbury Crossing", state_code: "MA" },
      want: "Roxbury Crossing, MA",
    },
    {
      name: "a label with no state stands alone",
      row: { city: "Toronto", locality: null, state_code: null },
      want: "Toronto",
    },
    {
      name: "a picked point outside the US has no state to add",
      row: { city: null, locality: "Budapest", state_code: null },
      want: "Budapest",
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
