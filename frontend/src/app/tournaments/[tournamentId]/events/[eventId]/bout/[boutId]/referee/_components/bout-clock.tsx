import { useState } from "react";
import { cn } from "cn";
import PauseOutlined from "@mui/icons-material/PauseOutlined";
import PlayArrowOutlined from "@mui/icons-material/PlayArrowOutlined";

import { Button } from "@/components/primitives/button";

import { ClockTimeEditor } from "./clock-time-editor";
import { formatClock } from "./clock-format";

const NUDGE_MS = 10_000;

interface BoutClockProps {
  remainingMs: number;
  limitMs: number;
  running: boolean;
  saveFailed: boolean;
  // The bout is being scored, so the clock may run.
  canRun: boolean;
  // The bout is active, so the server accepts a changed time.
  canAdjust: boolean;
  onStart: () => void;
  onStop: () => void;
  onSetRemaining: (remainingMs: number) => void;
  onAddRemaining: (deltaMs: number) => void;
}

export function BoutClock({
  remainingMs,
  limitMs,
  running,
  saveFailed,
  canRun,
  canAdjust,
  onStart,
  onStop,
  onSetRemaining,
  onAddRemaining,
}: BoutClockProps) {
  const [editing, setEditing] = useState(false);
  const expired = remainingMs === 0;
  const time = (
    <output
      aria-label="Time remaining"
      className={cn("text-5xl font-semibold text-obsidian tabular-nums", expired && "text-red-dark")}
    >
      {formatClock(remainingMs)}
    </output>
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-3 rounded-[12px] border border-outline bg-card px-4 py-3 shadow-sm">
        {editing ? (
          <ClockTimeEditor
            remainingMs={remainingMs}
            limitMs={limitMs}
            onSave={(next) => {
              onSetRemaining(next);
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <div className="flex items-center gap-3">
            {canAdjust ? (
              // Editing is done at a halt, so opening the editor stops the clock.
              <Button
                variant={null}
                size={null}
                aria-label="Edit time remaining"
                onClick={() => {
                  onStop();
                  setEditing(true);
                }}
                className="flex-1 touch-manipulation justify-start"
              >
                {time}
              </Button>
            ) : (
              <div className="flex-1">{time}</div>
            )}
            {expired ? (
              <p className="text-base font-semibold tracking-wide text-red-dark uppercase">Time</p>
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
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="tonal"
            aria-label="Take 10 seconds off the clock"
            disabled={!canAdjust || remainingMs === 0}
            onClick={() => onAddRemaining(-NUDGE_MS)}
            className="h-12 touch-manipulation rounded-xl text-base tabular-nums"
          >
            −10s
          </Button>
          <Button
            variant="tonal"
            aria-label="Put 10 seconds back on the clock"
            disabled={!canAdjust || remainingMs === limitMs}
            onClick={() => onAddRemaining(NUDGE_MS)}
            className="h-12 touch-manipulation rounded-xl text-base tabular-nums"
          >
            +10s
          </Button>
        </div>
      </div>
      {saveFailed && (
        <p role="alert" className="text-xs text-red-dark">
          The clock couldn&apos;t be saved. It will try again at the next save.
        </p>
      )}
    </div>
  );
}
