import { poolStageResultFilterChips, withoutPoolStageResultFilter } from "./pool-stage-result-filter-chips";
import { NO_POOL_STAGE_RESULT_FILTERS } from "./pool-stage-result-query";

const APPLIED = { status: "eliminated" as const, poolNumber: 2 };

describe("poolStageResultFilterChips", () => {
  it.each([
    { name: "no filters", filters: NO_POOL_STAGE_RESULT_FILTERS, want: [] },
    { name: "status and pool", filters: APPLIED, want: ["Status: Eliminated", "Pool: 2"] },
  ])("labels $name", ({ filters, want }) => {
    const labels = poolStageResultFilterChips(filters)
      .filter(({ value }) => value)
      .map(({ name, value }) => `${name}: ${value}`);

    expect(labels).toEqual(want);
  });
});

describe("withoutPoolStageResultFilter", () => {
  it.each([
    { param: "status" as const, want: { status: null, poolNumber: 2 } },
    { param: "poolNumber" as const, want: { status: "eliminated", poolNumber: null } },
  ])("clears only $param", ({ param, want }) => {
    expect(withoutPoolStageResultFilter(APPLIED, param)).toEqual(want);
  });
});
