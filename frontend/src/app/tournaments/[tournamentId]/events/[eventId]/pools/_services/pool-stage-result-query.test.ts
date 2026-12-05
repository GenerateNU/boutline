import { NO_POOL_STAGE_RESULT_FILTERS, poolStageResultParams } from "./pool-stage-result-query";

describe("poolStageResultParams", () => {
  it.each([
    { name: "nothing set", search: "", filters: NO_POOL_STAGE_RESULT_FILTERS, want: {} },
    { name: "blank search", search: "   ", filters: NO_POOL_STAGE_RESULT_FILTERS, want: {} },
    { name: "a trimmed search", search: " chen ", filters: NO_POOL_STAGE_RESULT_FILTERS, want: { q: "chen" } },
    {
      name: "everything set",
      search: "chen",
      filters: { status: "advanced" as const, poolNumber: 3 },
      want: { q: "chen", status: "advanced", pool: 3 },
    },
  ])("returns $want for $name", ({ search, filters, want }) => {
    expect(poolStageResultParams(search, filters)).toEqual(want);
  });
});
