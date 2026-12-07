import { EventDraft } from "./_types/tournament-draft";
import { EMPTY_TOURNAMENT_DRAFT, newEventDraft } from "./tournament-draft-helpers";
import {
  AGE_CATEGORIES,
  AGE_CATEGORY_VALUES,
  AUTHORITIES,
  AUTHORITY_VALUES,
  eventRequest,
  localStartTime,
  QUALIFIER_OPTIONS,
  RATING_LEVELS,
  RATING_LEVEL_VALUES,
  tournamentRequest,
} from "./tournament-request-helpers";

describe("option lists", () => {
  it.each([
    { name: "authorities", options: AUTHORITIES, want: ["askFRED", "USA Fencing", "FIE", "Other"] },
    { name: "age categories", options: AGE_CATEGORIES, want: ["Y8", "Y10", "Y12", "Y14", "Cadet", "Junior", "Senior", "Veteran", "Open"] },
    {
      name: "rating levels",
      options: RATING_LEVELS,
      want: ["Open", "B and under", "C and under", "D and under", "E and under", "Unrated"],
    },
    { name: "qualifier", options: QUALIFIER_OPTIONS, want: ["No", "Yes"] },
  ])("keeps the form's $name labels in order", ({ options, want }) => {
    expect(options).toEqual(want);
  });
});

describe("localStartTime", () => {
  it("reads the date and time as local wall clock", () => {
    expect(localStartTime("2026-11-20", "09:30")).toBe(new Date(2026, 10, 20, 9, 30).toISOString());
  });
});

describe("tournamentRequest", () => {
  it.each(Object.entries(AUTHORITY_VALUES))("sends authority %s as %s", (authority, wire) => {
    const draft = {
      name: " Open ",
      location: " Boston, MA ",
      venue: "Cabot",
      date: "2026-11-20",
      time: "09:00",
      authority,
      saved: false,
      events: [],
    };

    expect(tournamentRequest(draft)).toEqual({
      name: "Open",
      city: "Boston, MA",
      venue: "Cabot",
      start_time: localStartTime("2026-11-20", "09:00"),
      sanctioning_authority: wire,
      visibility: "private",
    });
  });

  it.each([
    { name: "the default draft", draft: EMPTY_TOURNAMENT_DRAFT, want: "private" },
    { name: "a public draft", draft: { ...EMPTY_TOURNAMENT_DRAFT, visibility: "public" as const }, want: "public" },
    { name: "a draft saved before visibility existed", draft: { ...EMPTY_TOURNAMENT_DRAFT, visibility: undefined }, want: "private" },
  ])("sends $want for $name", ({ draft, want }) => {
    expect(tournamentRequest({ ...draft, date: "2026-11-20", time: "09:00", authority: "FIE" }).visibility).toBe(want);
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
    ...Object.entries(AGE_CATEGORY_VALUES).map(([label, wire]) => ({ patch: { ageCategory: label }, key: "age_category", wire })),
    ...Object.entries(RATING_LEVEL_VALUES).map(([label, wire]) => ({ patch: { ratingLevel: label }, key: "rating_limit", wire })),
    { patch: { qualifier: "Yes" }, key: "qualifier", wire: true },
  ])("sends $patch as $key=$wire", ({ patch, key, wire }) => {
    expect(eventRequest({ ...FILLED, ...patch })).toMatchObject({ [key]: wire });
  });
});
