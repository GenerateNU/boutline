import { cn } from "cn";
import PauseOutlined from "@mui/icons-material/PauseOutlined";
import PlayArrowOutlined from "@mui/icons-material/PlayArrowOutlined";

import { Button } from "@/components/primitives/button";

interface BoutClockProps {
  remainingMs: number;
  running: boolean;
  saveFailed: boolean;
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

export function BoutClock({ remainingMs, running, saveFailed, canRun, onStart, onStop }: BoutClockProps) {
  const expired = remainingMs === 0;

  return (
    <div className="flex flex-col gap-2">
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
      {saveFailed && (
        <p role="alert" className="text-xs text-destructive">
          The clock couldn&apos;t be saved. It will try again at the next save.
        </p>
      )}
    </div>
  );
}
