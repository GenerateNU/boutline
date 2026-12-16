export type DemoScenarioId = "created" | "pools_started" | "pools_one_left" | "de_started" | "de_final";

export type DemoStoryStage = "setup" | "pools" | "pools_done" | "tableau" | "final" | "finished";

export interface DemoFocus {
  pool_id?: string;
  bout_id?: string;
}

export interface DemoScenarioResult {
  tournament_id: string;
  event_id: string;
  code: string;
  name: string;
  referee_email: string;
  focus: DemoFocus;
}

export interface DemoTournamentSummary {
  tournament_id: string;
  event_id: string;
  code: string;
  name: string;
  referee_email: string;
  created_at: string;
}

export interface DemoTournamentState extends DemoTournamentSummary {
  stage: DemoStoryStage;
  focus: DemoFocus;
  can_reset: boolean;
}

export interface DemoTournamentList {
  data: DemoTournamentSummary[];
  total: number;
  limit: number;
  offset: number;
}
