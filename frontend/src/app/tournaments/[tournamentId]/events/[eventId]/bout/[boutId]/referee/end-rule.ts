import { ScoringPhase } from "./_types/scoring-state";

interface EndRuleInput {
  phase: ScoringPhase;
  scores: [number, number];
  // The referee runs the clock on this screen.
  timed: boolean;
  timeUp: boolean;
  inOvertime: boolean;
}

const TIME_LEFT_MESSAGE = "You can end the bout once time runs out.";

// Why the referee can't end the bout yet, or null when they can. When time is kept
// elsewhere the referee decides when it's up, and a tie in overtime goes to the
// advantage fencer.
export function endBlocker({ phase, scores, timed, timeUp, inOvertime }: EndRuleInput): string | null {
  if (phase.kind === "decided") {
    return null;
  }
  if (!inOvertime && scores[0] === scores[1]) {
    return "A tied bout can't end. Start overtime.";
  }
  if (timed && !timeUp) {
    return TIME_LEFT_MESSAGE;
  }
  return null;
}
