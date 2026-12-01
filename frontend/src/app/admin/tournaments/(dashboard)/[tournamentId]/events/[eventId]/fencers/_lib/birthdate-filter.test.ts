import { parseBirthdateFilter } from "./birthdate-filter";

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
