import { ScoringPhase } from "./_types/scoring-state";

interface EndRuleInput {
  phase: ScoringPhase;
  scores: [number, number];
  // The referee runs the clock on this screen.
  timed: boolean;
  timeUp: boolean;
}

// Why the referee can't end the bout yet, or null when they can. A bout short of the
// winning score ends at time: when the referee keeps time elsewhere they decide when
// that is, and a tie goes to priority rather than ending.
export function endBlocker({ phase, scores, timed, timeUp }: EndRuleInput): string | null {
  if (phase.kind === "decided") {
    return null;
  }
  if (scores[0] === scores[1]) {
    return "A tied bout can't end. Fence for priority.";
  }
  if (timed && !timeUp) {
    return "You can end the bout once time runs out.";
  }
  return null;
}
