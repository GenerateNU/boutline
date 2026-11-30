import FlagOutlined from "@mui/icons-material/FlagOutlined";
import UndoOutlined from "@mui/icons-material/UndoOutlined";

import { Button } from "@/components/primitives/button";

import { ScoringPhase } from "../_types/scoring-state";

interface PhaseControlsProps {
  phase: ScoringPhase;
  canUndo: boolean;
  onEnd: () => void;
  onUndo: () => void;
}

export function PhaseControls({ phase, canUndo, onEnd, onUndo }: PhaseControlsProps) {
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
      return undoButton;
    case "decided":
      return (
        <>
          <Button onClick={onEnd} className="h-14 w-full touch-manipulation rounded-xl text-base">
            <FlagOutlined />
            End bout
          </Button>
          {undoButton}
        </>
      );
    case "not-started":
    case "over":
      return null;
  }
}
