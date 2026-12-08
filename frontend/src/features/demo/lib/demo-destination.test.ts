import { scenarioDestination, storyShortcuts } from "@/features/demo/lib/demo-destination";
import { DemoStoryStage, DemoTournamentState } from "@/features/demo/types/demo";

const BASE = {
  tournament_id: "t1",
  event_id: "e1",
  code: "ABC123",
  name: "Demo",
  referee_email: "ref@boutline.dev",
};

describe("scenarioDestination", () => {
  it.each([
    { name: "a pool goes to the pool page", focus: { pool_id: "p1", bout_id: "b1" }, href: "/admin/tournaments/t1/events/e1/pools/p1" },
    { name: "a bout alone goes to the referee screen", focus: { bout_id: "b1" }, href: "/tournaments/t1/events/e1/bout/b1/referee" },
    { name: "no focus goes to the dashboard", focus: {}, href: "/admin/tournaments/t1" },
  ])("$name", ({ focus, href }) => {
    expect(scenarioDestination({ ...BASE, focus })).toBe(href);
  });
});

describe("storyShortcuts", () => {
  const state = (stage: DemoStoryStage): DemoTournamentState => ({
    ...BASE,
    created_at: "2026-12-08T00:00:00Z",
    stage,
    focus: { pool_id: "p1", bout_id: "b1" },
    can_reset: true,
  });
  const DASHBOARDS = [
    { label: "Tournament dashboard", href: "/admin/tournaments/t1" },
    { label: "Event dashboard", href: "/admin/tournaments/t1/events/e1" },
  ];
  const REFEREE = "/tournaments/t1/events/e1/bout/b1/referee";

  it.each([
    { stage: "setup", lead: [], spectator: "/tournaments/t1" },
    {
      stage: "pools",
      lead: [
        { label: "Pool to referee", href: "/admin/tournaments/t1/events/e1/pools/p1" },
        { label: "Referee next bout", href: REFEREE },
      ],
      spectator: "/tournaments/t1/events/e1/pooling",
    },
    { stage: "pools_done", lead: [], spectator: "/tournaments/t1/events/e1/pooling" },
    { stage: "tableau", lead: [{ label: "Referee next bout", href: REFEREE }], spectator: "/tournaments/t1/events/e1/tableau" },
    { stage: "final", lead: [{ label: "Referee the final", href: REFEREE }], spectator: "/tournaments/t1/events/e1/tableau" },
    { stage: "finished", lead: [], spectator: "/tournaments/t1/events/e1/results" },
  ] as const)("lists the $stage shortcuts in order", ({ stage, lead, spectator }) => {
    expect(storyShortcuts(state(stage))).toEqual([...lead, ...DASHBOARDS, { label: "Spectator view", href: spectator }]);
  });
});
