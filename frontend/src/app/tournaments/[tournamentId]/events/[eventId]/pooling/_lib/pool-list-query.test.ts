import { DEFAULT_POOL_FILTERS, hasActiveFilters, poolListParams, poolQueryKey } from "./pool-list-query";

describe("hasActiveFilters", () => {
  it.each([
    { case: "the defaults", filters: {}, expected: false },
    { case: "a whitespace-only fencer", filters: { fencer: "   " }, expected: false },
    { case: "only a sort", filters: { sort: "strip" as const }, expected: false },
    { case: "a fencer", filters: { fencer: "yan" }, expected: true },
    { case: "a club", filters: { club: "boston" }, expected: true },
    { case: "a status", filters: { status: "ended" as const }, expected: true },
    { case: "a pool number", filters: { poolNumber: 1 }, expected: true },
  ])("is $expected for $case", ({ filters, expected }) => {
    expect(hasActiveFilters({ ...DEFAULT_POOL_FILTERS, ...filters })).toBe(expected);
  });
});

describe("poolQueryKey of poolListParams", () => {
  it.each([
    { case: "nothing set", search: "", filters: {}, key: "event_id=e" },
    { case: "a padded search", search: "  maya ", filters: {}, key: "event_id=e&q=maya" },
    {
      case: "every filter",
      search: "x",
      filters: { fencer: " Zoe ", club: "MIT", status: "active" as const, poolNumber: 3, sort: "strip" as const },
      key: "event_id=e&q=x&fencer=Zoe&club=MIT&status=active&number=3&sort=strip",
    },
    { case: "the default sort", search: "", filters: { sort: "number" as const }, key: "event_id=e" },
    { case: "a sort", search: "", filters: { sort: "start_time" as const }, key: "event_id=e&sort=start_time" },
  ])("is $key for $case", ({ search, filters, key }) => {
    expect(poolQueryKey(poolListParams("e", search, { ...DEFAULT_POOL_FILTERS, ...filters }))).toBe(key);
  });
});
