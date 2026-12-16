import { poolFilterChips, withoutPoolFilter } from "./pool-filter-chips";
import { DEFAULT_POOL_FILTERS } from "./pool-list-query";

const APPLIED = { fencer: " Zoe Kim ", club: "MIT Fencing", status: "active" as const, poolNumber: 3, sort: "strip" as const };

describe("poolFilterChips", () => {
  it.each([
    { name: "no filters", filters: DEFAULT_POOL_FILTERS, want: [] },
    {
      name: "every filter, ignoring sort",
      filters: APPLIED,
      want: ["Fencer: Zoe Kim", "Club: MIT Fencing", "Status: In Progress", "Pool: 3"],
    },
  ])("labels $name", ({ filters, want }) => {
    const labels = poolFilterChips(filters)
      .filter(({ value }) => value)
      .map(({ name, value }) => `${name}: ${value}`);

    expect(labels).toEqual(want);
  });
});

describe("withoutPoolFilter", () => {
  it.each([
    { param: "fencer" as const, want: { ...APPLIED, fencer: "" } },
    { param: "club" as const, want: { ...APPLIED, club: "" } },
    { param: "status" as const, want: { ...APPLIED, status: null } },
    { param: "poolNumber" as const, want: { ...APPLIED, poolNumber: null } },
  ])("clears only $param", ({ param, want }) => {
    expect(withoutPoolFilter(APPLIED, param)).toEqual(want);
  });
});
