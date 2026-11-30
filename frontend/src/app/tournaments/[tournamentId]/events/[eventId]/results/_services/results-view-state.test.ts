import { resultsViewState } from "./results-view-state";

describe("resultsViewState", () => {
  it.each([
    {
      name: "pools active",
      poolStageStatus: "active",
      directEliminationStatus: null,
      eventStatus: "active",
      expected: "empty",
    },
    {
      name: "pools ended, DE upcoming",
      poolStageStatus: "ended",
      directEliminationStatus: "upcoming",
      eventStatus: "active",
      expected: "qualifying",
    },
    {
      name: "pools ended, DE active",
      poolStageStatus: "ended",
      directEliminationStatus: "active",
      eventStatus: "active",
      expected: "qualifying",
    },
    {
      name: "pools ended, DE ended",
      poolStageStatus: "ended",
      directEliminationStatus: "ended",
      eventStatus: "ended",
      expected: "final",
    },
    {
      name: "pools ended, no DE, event ended",
      poolStageStatus: "ended",
      directEliminationStatus: null,
      eventStatus: "ended",
      expected: "final",
    },
    {
      name: "pools ended, no DE, event active",
      poolStageStatus: "ended",
      directEliminationStatus: null,
      eventStatus: "active",
      expected: "qualifying",
    },
    {
      name: "no pool stage, event upcoming",
      poolStageStatus: null,
      directEliminationStatus: null,
      eventStatus: "upcoming",
      expected: "empty",
    },
  ] as const)("$name -> $expected", ({ poolStageStatus, directEliminationStatus, eventStatus, expected }) => {
    expect(resultsViewState({ poolStageStatus, directEliminationStatus, eventStatus })).toBe(expected);
  });
});
