import { DemoScenarioResult, DemoTournamentState } from "@/features/demo/types/demo";

interface DemoShortcut {
  label: string;
  href: string;
}

const REFEREE_LABELS: Partial<Record<DemoTournamentState["stage"], string>> = {
  pools: "Referee next bout",
  tableau: "Referee next bout",
  final: "Referee the final",
};

export function scenarioDestination({ tournament_id, event_id, focus }: DemoScenarioResult): string {
  if (focus.pool_id) {
    return `/admin/tournaments/${tournament_id}/events/${event_id}/pools/${focus.pool_id}`;
  }
  if (focus.bout_id) {
    return `/tournaments/${tournament_id}/events/${event_id}/bout/${focus.bout_id}/referee`;
  }
  return `/admin/tournaments/${tournament_id}`;
}

export function storyShortcuts({ tournament_id: t, event_id: e, stage, focus }: DemoTournamentState): DemoShortcut[] {
  const shortcuts: DemoShortcut[] = [];
  const refereeLabel = REFEREE_LABELS[stage];

  if (stage === "pools" && focus.pool_id) {
    shortcuts.push({ label: "Pool to referee", href: `/admin/tournaments/${t}/events/${e}/pools/${focus.pool_id}` });
  }
  if (refereeLabel && focus.bout_id) {
    shortcuts.push({ label: refereeLabel, href: `/tournaments/${t}/events/${e}/bout/${focus.bout_id}/referee` });
  }
  shortcuts.push(
    { label: "Tournament dashboard", href: `/admin/tournaments/${t}` },
    { label: "Event dashboard", href: `/admin/tournaments/${t}/events/${e}` },
    { label: "Spectator view", href: spectatorHref(stage, t, e) },
  );
  return shortcuts;
}

function spectatorHref(stage: DemoTournamentState["stage"], t: string, e: string) {
  switch (stage) {
    case "setup":
      return `/tournaments/${t}`;
    case "pools":
    case "pools_done":
      return `/tournaments/${t}/events/${e}/pooling`;
    case "tableau":
    case "final":
      return `/tournaments/${t}/events/${e}/tableau`;
    case "finished":
      return `/tournaments/${t}/events/${e}/results`;
  }
}
