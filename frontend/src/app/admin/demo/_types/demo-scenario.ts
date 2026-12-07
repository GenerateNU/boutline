export type DemoScenarioId = "created" | "pools_started" | "pools_one_left" | "de_started" | "de_final";

export interface DemoScenarioResult {
  tournament_id: string;
  event_id: string;
  code: string;
  name: string;
  referee_email: string;
  focus: { pool_id?: string; bout_id?: string };
}
