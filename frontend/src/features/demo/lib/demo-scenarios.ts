import { DemoScenarioId } from "@/features/demo/types/demo";

interface DemoScenarioDefinition {
  id: DemoScenarioId;
  title: string;
  description: string;
}

export const DEMO_SCENARIOS: DemoScenarioDefinition[] = [
  {
    id: "created",
    title: "Not started",
    description: "Tournament created with 20 of 24 fencers checked in. Run check-in, start the tournament, then seed the pools live.",
  },
  {
    id: "pools_started",
    title: "Pools underway",
    description: "Four pools of six with three bouts each fenced. Referee the next bout.",
  },
  {
    id: "pools_one_left",
    title: "Last pool bout",
    description: "One pool bout left. Referee it, then confirm the pool stage.",
  },
  {
    id: "de_started",
    title: "Tableau drawn",
    description: "Pools confirmed and the round of 16 under way. Referee a tableau bout.",
  },
  {
    id: "de_final",
    title: "Final to fence",
    description: "Everything fenced except the final.",
  },
];
