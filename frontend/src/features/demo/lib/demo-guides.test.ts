import { demoGuide } from "@/features/demo/lib/demo-guides";
import { DemoStoryStage, DemoTournamentSummary } from "@/features/demo/types/demo";

const DEMO: DemoTournamentSummary = {
  tournament_id: "t1",
  event_id: "e1",
  code: "ABC123",
  name: "Demo",
  referee_email: "ref@boutline.dev",
  created_at: "2026-12-08T00:00:00Z",
};
const STAGES: DemoStoryStage[] = ["setup", "pools", "pools_done", "tableau", "final", "finished"];

describe("demoGuide", () => {
  it.each(STAGES)("gives admin, referee and spectator steps at %s", (stage) => {
    const steps = demoGuide(stage, DEMO);

    expect(steps.map((step) => step.device)).toEqual(["admin", "referee", "spectator"]);
    expect(steps[1].text).toContain("ref@boutline.dev");
    expect(steps[2].text).toContain("Menu → Find Private Tournament → ABC123");
  });

  it.each([
    { stage: "setup", admin: "start the tournament, then generate pools" },
    { stage: "pools", admin: "pool grid" },
    { stage: "pools_done", admin: "confirm the pool stage" },
    { stage: "finished", admin: "Jump back" },
  ] as const)("tells the admin what to do at $stage", ({ stage, admin }) => {
    expect(demoGuide(stage, DEMO)[0].text).toContain(admin);
  });
});
