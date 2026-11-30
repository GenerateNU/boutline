import { cn } from "cn";
import PauseOutlined from "@mui/icons-material/PauseOutlined";
import PlayArrowOutlined from "@mui/icons-material/PlayArrowOutlined";

import { Button } from "@/components/primitives/button";

interface BoutClockProps {
  remainingMs: number;
  running: boolean;
  canRun: boolean;
  onStart: () => void;
  onStop: () => void;
}

// Rounds up, so the display reads 0:00 only once time has actually run out.
function formatClock(remainingMs: number) {
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function BoutClock({ remainingMs, running, canRun, onStart, onStop }: BoutClockProps) {
  const expired = remainingMs === 0;

  return (
    <div className="flex items-center gap-3 rounded-lg border border-foreground px-4 py-3">
      <output
        aria-label="Time remaining"
        className={cn("flex-1 text-5xl font-medium tabular-nums", expired && "text-destructive")}
      >
        {formatClock(remainingMs)}
      </output>
      {expired ? (
        <p className="text-base font-medium tracking-wide text-destructive uppercase">Time</p>
      ) : running ? (
        <Button variant="outline" onClick={onStop} className="h-14 touch-manipulation rounded-xl px-6 text-base">
          <PauseOutlined />
          Stop clock
        </Button>
      ) : (
        <Button disabled={!canRun} onClick={onStart} className="h-14 touch-manipulation rounded-xl px-6 text-base">
          <PlayArrowOutlined />
          Start clock
        </Button>
      )}
    </div>
  );
}
