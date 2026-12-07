import { matchingSuggestions, poolFilterOptions } from "./pool-filter-options";

describe("poolFilterOptions", () => {
  it("maps the response's options to the filter sheet's shape", () => {
    expect(
      poolFilterOptions({ pool_numbers: [1, 2], fencers: ["Ava Johnson"], clubs: ["MIT Fencing"] }),
    ).toEqual({ fencers: ["Ava Johnson"], clubs: ["MIT Fencing"], poolNumbers: [1, 2] });
  });
});

describe("matchingSuggestions", () => {
  const options = ["Caitlin Lee", "Claire Min", "Zoe Kim"];

  it.each([
    { query: "", expected: null },
    { query: "   ", expected: null },
    { query: "zoe", expected: ["Zoe Kim"] },
    { query: " LE ", expected: ["Caitlin Lee"] },
    { query: "c", expected: ["Caitlin Lee", "Claire Min"] },
    { query: "zzz", expected: [] },
  ])("matches '$query'", ({ query, expected }) => {
    expect(matchingSuggestions(options, query)?.map(({ label }) => label) ?? null).toEqual(expected);
  });
});
