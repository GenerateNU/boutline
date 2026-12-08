export const OVERTIME_SECONDS = 60;

interface OvertimeRuleInput {
  scores: [number, number];
  // The referee runs the clock on this screen.
  timed: boolean;
  timeUp: boolean;
}

// Why overtime can't start yet, or null when it can.
export function overtimeBlocker({ scores, timed, timeUp }: OvertimeRuleInput): string | null {
  if (scores[0] !== scores[1]) {
    return "Overtime is only for a tied score.";
  }
  if (timed && !timeUp) {
    return "Overtime starts once time runs out.";
  }
  return null;
}
