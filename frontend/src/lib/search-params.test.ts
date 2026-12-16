import { readStringParam, toQuery } from "@/lib/search-params";

describe("readStringParam", () => {
  it.each([
    { name: "a trimmed value", query: { q: "  epee " }, want: "epee" },
    { name: "an absent key", query: {}, want: "" },
    { name: "a repeated key", query: { q: ["a", "b"] }, want: "" },
  ])("returns $name", ({ query, want }) => {
    expect(readStringParam(query, "q")).toBe(want);
  });
});

describe("toQuery", () => {
  it("keeps a single value a string", () => {
    expect(toQuery(new URLSearchParams("q=epee"))).toEqual({ q: "epee" });
  });

  it("turns a repeated key into an array, matching Next.js's own searchParams", () => {
    expect(toQuery(new URLSearchParams("near=0,0&near=1,1"))).toEqual({ near: ["0,0", "1,1"] });
  });
});
