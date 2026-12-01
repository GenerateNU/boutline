import { readStringParam } from "@/lib/search-params";

describe("readStringParam", () => {
  it.each([
    { name: "a trimmed value", query: { q: "  epee " }, want: "epee" },
    { name: "an absent key", query: {}, want: "" },
    { name: "a repeated key", query: { q: ["a", "b"] }, want: "" },
  ])("returns $name", ({ query, want }) => {
    expect(readStringParam(query, "q")).toBe(want);
  });
});
