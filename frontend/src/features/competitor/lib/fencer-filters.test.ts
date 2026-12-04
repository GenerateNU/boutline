import { parseAdminFencerFilters, parseBirthdateFilter, parseFencerFilters } from "@/features/competitor/lib/fencer-filters";

describe("parseFencerFilters", () => {
  it.each([
    {
      name: "a valid weapon and ageCategory",
      query: { weapon: "foil", ageCategory: "cadet" },
      want: { search: "", team: undefined, rating: undefined, gender: undefined, weapon: "foil", ageCategory: "cadet" },
    },
    {
      name: "an unknown weapon value",
      query: { weapon: "quarterstaff" },
      want: { search: "", team: undefined, rating: undefined, gender: undefined, weapon: undefined, ageCategory: undefined },
    },
    {
      name: "an unknown ageCategory value",
      query: { ageCategory: "ancient" },
      want: { search: "", team: undefined, rating: undefined, gender: undefined, weapon: undefined, ageCategory: undefined },
    },
    {
      name: "a repeated-array weapon param",
      query: { weapon: ["foil", "sabre"] },
      want: { search: "", team: undefined, rating: undefined, gender: undefined, weapon: undefined, ageCategory: undefined },
    },
    {
      name: "an over-length team",
      query: { team: "a".repeat(121) },
      want: { search: "", team: undefined, rating: undefined, gender: undefined, weapon: undefined, ageCategory: undefined },
    },
  ])("returns $name", ({ query, want }) => {
    expect(parseFencerFilters(query)).toEqual(want);
  });
});

describe("parseBirthdateFilter", () => {
  it.each([
    { value: "2004-10-31", want: "2004-10-31" },
    { value: "10/31/2004", want: undefined },
    { value: "", want: undefined },
    { value: "2999-01-01", want: undefined },
  ])("parses $value", ({ value, want }) => {
    expect(parseBirthdateFilter(value)).toBe(want);
  });
});

describe("parseAdminFencerFilters", () => {
  const NONE = { checkedIn: undefined, birthdate: undefined, division: undefined };

  it.each([
    { name: "nothing set", query: {}, want: { checkedIn: undefined, birthdate: undefined, division: undefined } },
    {
      name: "every valid filter",
      query: { checkedIn: "true", birthdate: "2004-10-31", division: "Division I-A" },
      want: { checkedIn: "true", birthdate: "2004-10-31", division: "Division I-A" },
    },
    { name: "an unknown checkedIn value", query: { checkedIn: "maybe" }, want: NONE },
    { name: "a future birth date", query: { birthdate: "2999-01-01" }, want: NONE },
    { name: "an unknown division", query: { division: "Division IV" }, want: NONE },
    { name: "a repeated-array checkedIn param", query: { checkedIn: ["true", "false"] }, want: NONE },
  ])("returns $name", ({ query, want }) => {
    expect(parseAdminFencerFilters(query)).toEqual(want);
  });
});
