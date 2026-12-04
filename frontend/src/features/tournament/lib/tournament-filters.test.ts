import {
  DEFAULT_RADIUS_MI,
  MAX_RADIUS_MI,
  MIN_RADIUS_MI,
  parseTournamentFilters,
} from "@/features/tournament/lib/tournament-filters";

describe("parseTournamentFilters", () => {
  it.each([
    {
      name: "empty params",
      query: {},
      want: {
        status: undefined,
        date: undefined,
        search: "",
        tz: undefined,
      },
    },
    {
      name: "a missing date with a time zone",
      query: { tz: "America/New_York" },
      want: { date: undefined, tz: "America/New_York" },
    },
    {
      name: "valid params",
      query: {
        status: "active",
        date: "2026-10-05",
        q: " open ",
        tz: "America/New_York",
      },
      want: {
        status: "active",
        date: "2026-10-05",
        search: "open",
        tz: "America/New_York",
      },
    },
    {
      name: "invalid params",
      query: {
        status: "bogus",
        date: "2026-02-31",
        q: ["a", "b"],
        tz: ["x", "y"],
      },
      want: {
        status: undefined,
        date: undefined,
        search: "",
        tz: undefined,
      },
    },
  ])("parses $name", ({ query, want }) => {
    expect(parseTournamentFilters(query)).toMatchObject(want);
  });

  it.each([
    { name: "a trimmed club", query: { club: " Allez Fencing " }, want: { club: "Allez Fencing", country: undefined } },
    { name: "a club at the length limit", query: { club: "a".repeat(120) }, want: { club: "a".repeat(120), country: undefined } },
    { name: "a too-long club", query: { club: "a".repeat(121) }, want: { club: undefined, country: undefined } },
    { name: "a valid country", query: { country: "CA" }, want: { club: undefined, country: "CA" } },
    { name: "a lowercase country", query: { country: "ca" }, want: { club: undefined, country: undefined } },
    { name: "a too-long country", query: { country: "ZZZ" }, want: { club: undefined, country: undefined } },
    { name: "an array country", query: { country: ["CA", "US"] }, want: { club: undefined, country: undefined } },
  ])("parses club and country for $name", ({ query, want }) => {
    expect(parseTournamentFilters(query)).toMatchObject(want);
  });

  // toMatchObject treats an absent key as a pass when the expected value is
  // undefined, so every case here spells out all three proximity keys.
  it.each([
    {
      name: "a point with a radius and a label",
      query: { near: "42.3601,-71.0589", radius_mi: "25", near_label: "Boston, MA" },
      want: { near: "42.3601,-71.0589", radiusMi: 25, nearLabel: "Boston, MA" },
    },
    {
      name: "a point with no label, meaning the viewer's own position",
      query: { near: "42.3601,-71.0589", radius_mi: "25" },
      want: { near: "42.3601,-71.0589", radiusMi: 25, nearLabel: undefined },
    },
    {
      name: "a point with no radius falls back to the default",
      query: { near: "0,0" },
      want: { near: "0,0", radiusMi: DEFAULT_RADIUS_MI, nearLabel: undefined },
    },
    {
      name: "a radius below the minimum is clamped up",
      query: { near: "0,0", radius_mi: "1" },
      want: { near: "0,0", radiusMi: MIN_RADIUS_MI, nearLabel: undefined },
    },
    {
      name: "a radius above the maximum is clamped down",
      query: { near: "0,0", radius_mi: "9000" },
      want: { near: "0,0", radiusMi: MAX_RADIUS_MI, nearLabel: undefined },
    },
    {
      name: "a malformed point drops the radius and label with it",
      query: { near: "42.3601", radius_mi: "25", near_label: "Boston, MA" },
      want: { near: undefined, radiusMi: undefined, nearLabel: undefined },
    },
    {
      name: "a point off the globe is dropped",
      query: { near: "91,0", radius_mi: "25" },
      want: { near: undefined, radiusMi: undefined, nearLabel: undefined },
    },
    {
      name: "a longitude off the globe is dropped",
      query: { near: "0,181" },
      want: { near: undefined, radiusMi: undefined, nearLabel: undefined },
    },
    {
      name: "an array point is dropped",
      query: { near: ["0,0", "1,1"] },
      want: { near: undefined, radiusMi: undefined, nearLabel: undefined },
    },
    {
      name: "a radius with no point means nothing and is dropped",
      query: { radius_mi: "25" },
      want: { near: undefined, radiusMi: undefined, nearLabel: undefined },
    },
    {
      name: "an overlong label is dropped but the point survives",
      query: { near: "0,0", near_label: "x".repeat(121) },
      want: { near: "0,0", radiusMi: DEFAULT_RADIUS_MI, nearLabel: undefined },
    },
    {
      name: "a label is trimmed",
      query: { near: "0,0", near_label: "  Boston, MA  " },
      want: { near: "0,0", radiusMi: DEFAULT_RADIUS_MI, nearLabel: "Boston, MA" },
    },
  ])("parses proximity for $name", ({ query, want }) => {
    expect(parseTournamentFilters(query)).toMatchObject(want);
  });

  it.each([
    { name: "an uppercase state", query: { state: "MA" }, want: { state: "MA" } },
    { name: "a lowercase state", query: { state: "ma" }, want: { state: "MA" } },
    { name: "a three-letter state", query: { state: "MASS" }, want: { state: undefined } },
    { name: "a one-letter state", query: { state: "M" }, want: { state: undefined } },
    { name: "a numeric state", query: { state: "12" }, want: { state: undefined } },
    { name: "an array state", query: { state: ["MA", "RI"] }, want: { state: undefined } },
  ])("parses the state for $name", ({ query, want }) => {
    expect(parseTournamentFilters(query)).toMatchObject(want);
  });
});
