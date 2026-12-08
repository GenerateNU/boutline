import { DemoStoryStage, DemoTournamentSummary } from "@/features/demo/types/demo";

export type DemoDevice = "admin" | "referee" | "spectator";

export interface DemoGuideStep {
  device: DemoDevice;
  text: string;
}

export const DEMO_DEVICE_LABELS: Record<DemoDevice, string> = {
  admin: "Admin laptop",
  referee: "Referee phone",
  spectator: "Spectator devices",
};

export const DEMO_STAGE_LABELS: Record<DemoStoryStage, string> = {
  setup: "Not started",
  pools: "Pools underway",
  pools_done: "Pools fenced",
  tableau: "Tableau underway",
  final: "Final to fence",
  finished: "Finished",
};

const ADMIN_TEXT: Record<DemoStoryStage, string> = {
  setup: "Fencers tab: check in the last 4, start the tournament, then generate pools on the event.",
  pools: "Watch the pool grid fill in.",
  pools_done: "Event dashboard: confirm the pool stage, then draw the tableau.",
  tableau: "The tableau fills in; Results once the final ends.",
  final: "The tableau fills in; Results once the final ends.",
  finished: "Jump back to any stage.",
};

const SPECTATOR_TEXT: Record<DemoStoryStage, string> = {
  setup: "the tournament page with its fencers",
  pools: "pools updating live",
  pools_done: "Pool Results",
  tableau: "the Tableau filling in",
  final: "the Tableau, down to the final",
  finished: "the final Results",
};

export function demoGuide(stage: DemoStoryStage, demo: DemoTournamentSummary): DemoGuideStep[] {
  return [
    { device: "admin", text: ADMIN_TEXT[stage] },
    {
      device: "referee",
      text: `Sign in as ${demo.referee_email}, open the Demo button, pick this demo, then Referee next bout. Autoplay plays it out.`,
    },
    {
      device: "spectator",
      text: `Menu → Find Private Tournament → ${demo.code}. You should see ${SPECTATOR_TEXT[stage]}.`,
    },
  ];
}
