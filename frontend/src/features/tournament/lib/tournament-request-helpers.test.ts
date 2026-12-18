import { EventDraft } from "@/features/tournament/types/tournament-draft";
import { EMPTY_TOURNAMENT_DRAFT, newEventDraft } from "./tournament-draft-helpers";
import { AUTHORITY_VALUES, eventRequest, localStartTime, tournamentRequest } from "./tournament-request-helpers";

describe("localStartTime", () => {
  it("reads the date and time as local wall clock", () => {
    expect(localStartTime("2026-11-20", "09:30")).toBe(new Date(2026, 10, 20, 9, 30).toISOString());
  });
});

describe("tournamentRequest", () => {
  const BOSTON = { label: "Boston, MA", latitude: 42.3601, longitude: -71.0589, city: "Boston", state_code: "MA" };

  it.each(Object.entries(AUTHORITY_VALUES))("sends authority %s as %s", (authority, wire) => {
    const draft = {
      name: " Open ",
      location: BOSTON,
      venue: "Cabot",
      date: "2026-11-20",
      time: "09:00",
      authority,
      visibility: "private" as const,
      saved: false,
      demoFencers: false,
      events: [],
    };

    expect(tournamentRequest(draft)).toEqual({
      name: "Open",
      venue: "Cabot",
      start_time: localStartTime("2026-11-20", "09:00"),
      sanctioning_authority: wire,
      visibility: "private",
      location: { latitude: 42.3601, longitude: -71.0589, city: "Boston", state_code: "MA" },
    });
  });

  it.each([
    { name: "the default draft", draft: EMPTY_TOURNAMENT_DRAFT, want: "private" },
    { name: "a public draft", draft: { ...EMPTY_TOURNAMENT_DRAFT, visibility: "public" as const }, want: "public" },
  ])("sends $want for $name", ({ draft, want }) => {
    const filled = { ...draft, location: BOSTON, date: "2026-11-20", time: "09:00", authority: "FIE" };

    expect(tournamentRequest(filled).visibility).toBe(want);
  });

  it("omits city when the picked location has no locality", () => {
    const draft = {
      name: "Open",
      location: { label: "Somewhere", latitude: 1, longitude: 2, city: "", state_code: "MA" },
      venue: "Cabot",
      date: "2026-11-20",
      time: "09:00",
      authority: "Other",
      visibility: "private" as const,
      saved: false,
      demoFencers: false,
      events: [],
    };

    const request = tournamentRequest(draft);

    expect(request.location).toEqual({ latitude: 1, longitude: 2, state_code: "MA" });
    expect(request.location).not.toHaveProperty("city");
  });

  it("omits state_code for a location outside the US", () => {
    const draft = {
      name: "Open",
      location: { label: "Budapest, Hungary", latitude: 47.4979, longitude: 19.0402, city: "Budapest", state_code: "" },
      venue: "Cabot",
      date: "2026-11-20",
      time: "09:00",
      authority: "Other",
      visibility: "private" as const,
      saved: false,
      demoFencers: false,
      events: [],
    };

    const request = tournamentRequest(draft);

    expect(request.location).toEqual({ latitude: 47.4979, longitude: 19.0402, city: "Budapest" });
    expect(request.location).not.toHaveProperty("state_code");
  });
});

describe("eventRequest", () => {
  const FILLED: EventDraft = {
    ...newEventDraft(" Y14 Foil "),
    date: "2026-11-20",
    time: "10:00",
    weapon: "foil",
    genderMix: "female",
    ageCategory: "Y14",
    ratingLevel: "Open",
    qualifier: "No",
  };

  it("maps every label, sends weapon and gender as picked, and leaves the format out", () => {
    expect(eventRequest(FILLED)).toEqual({
      name: "Y14 Foil",
      start_time: localStartTime("2026-11-20", "10:00"),
      type: "individual",
      weapon: "foil",
      gender: "female",
      age_category: "y14",
      rating_limit: "open",
      qualifier: false,
    });
  });

  it.each([
    { patch: { ageCategory: "Cadet" }, key: "age_category", wire: "cadet" },
    { patch: { ratingLevel: "B and under" }, key: "rating_limit", wire: "b_and_under" },
    { patch: { qualifier: "Yes" }, key: "qualifier", wire: true },
  ])("sends $patch as $key=$wire", ({ patch, key, wire }) => {
    expect(eventRequest({ ...FILLED, ...patch })).toMatchObject({ [key]: wire });
  });
});
