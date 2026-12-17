import PlayArrowOutlined from "@mui/icons-material/PlayArrowOutlined";

import { ScoringPhase } from "@/features/scoring/types/scoring-state";
import { winnerFirst } from "@/features/scoring/lib/tally-helper";

import { ActionButton } from "./action-button";
import { Banner } from "./banner";

interface PhaseHeaderProps {
  phase: ScoringPhase;
  scores: [number, number];
  competitorIds: [string, string];
  starting: boolean;
  // Set once overtime has started.
  advantageName: string | null;
  nameOf: (competitorId: string) => string;
  onStart: () => void;
}

export function PhaseHeader({ phase, scores, competitorIds, starting, advantageName, nameOf, onStart }: PhaseHeaderProps) {
  const overtime = advantageName && (
    <Banner label="Overtime" className="gap-1 py-4">
      <p className="text-sm font-medium uppercase">Overtime</p>
      <p className="w-full text-xl font-semibold break-words">
        Advantage: <span className="uppercase">{advantageName}</span>
      </p>
    </Banner>
  );

  switch (phase.kind) {
    case "not-started":
      return (
        <ActionButton disabled={starting} onClick={onStart}>
          <PlayArrowOutlined />
          {starting ? "Starting…" : "Start match"}
        </ActionButton>
      );
    case "scoring":
      return overtime;
    case "decided": {
      const [winnerScore, loserScore] = winnerFirst(scores, competitorIds, phase.winnerId);
      return (
        <>
          {overtime}
          <Banner label="Result">
            <p className="w-full text-3xl font-semibold break-words">
              <span className="uppercase">{nameOf(phase.winnerId)}</span>{" "}
              <span className="whitespace-nowrap">
                wins {winnerScore} - {loserScore}
              </span>
            </p>
          </Banner>
        </>
      );
    }
    case "over":
      return (
        <Banner label="Bout over">
          <p className="text-4xl font-semibold tracking-wide uppercase">Bout over</p>
          {phase.winnerId && (
            <p className="w-full text-xl font-medium break-words">
              <span className="uppercase">{nameOf(phase.winnerId)}</span> wins
            </p>
          )}
        </Banner>
      );
  }
}
