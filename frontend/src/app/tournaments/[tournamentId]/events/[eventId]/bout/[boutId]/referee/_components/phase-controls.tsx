import UndoOutlined from "@mui/icons-material/UndoOutlined";

import { Button } from "@/components/primitives/button";

import { ScoringPhase } from "../_types/scoring-state";

import { EndBoutButton } from "./end-bout-button";

interface PhaseControlsProps {
  phase: ScoringPhase;
  canUndo: boolean;
  endBlocker: string | null;
  endResult: string;
  onEnd: () => void;
  onUndo: () => void;
}

export function PhaseControls({ phase, canUndo, endBlocker, endResult, onEnd, onUndo }: PhaseControlsProps) {
  const undoButton = (
    <Button
      variant="outline"
      disabled={!canUndo}
      onClick={onUndo}
      className="h-14 w-full touch-manipulation rounded-xl text-base"
    >
      <UndoOutlined />
      Undo last action
    </Button>
  );

  switch (phase.kind) {
    case "scoring":
    case "decided":
      return (
        <>
          {undoButton}
          <EndBoutButton
            blocker={endBlocker}
            result={endResult}
            decided={phase.kind === "decided"}
            onEnd={onEnd}
          />
        </>
      );
    case "not-started":
    case "over":
      return null;
  }
}
