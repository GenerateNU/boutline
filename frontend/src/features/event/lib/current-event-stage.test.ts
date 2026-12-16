import { currentEventStage } from "@/features/event/lib/current-event-stage";

describe("currentEventStage", () => {
  it.each([
    { name: "no pool stage yet", eventStatus: "upcoming", poolStageStatus: null, hasDirectElimination: false, want: "pools" },
    { name: "pool stage active", eventStatus: "active", poolStageStatus: "active", hasDirectElimination: false, want: "pools" },
    { name: "pool stage ended", eventStatus: "active", poolStageStatus: "ended", hasDirectElimination: false, want: "tableau" },
    { name: "direct elimination exists", eventStatus: "active", poolStageStatus: "ended", hasDirectElimination: true, want: "tableau" },
    { name: "event ended", eventStatus: "ended", poolStageStatus: "ended", hasDirectElimination: true, want: "results" },
  ] as const)("opens $want when $name", ({ want, ...input }) => {
    expect(currentEventStage(input)).toBe(want);
  });
});
