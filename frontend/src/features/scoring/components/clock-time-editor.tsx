import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Input } from "@/components/primitives/input";

import { formatClock, parseClock } from "@/features/scoring/lib/clock-format";

interface ClockTimeEditorProps {
  remainingMs: number;
  limitMs: number;
  onSave: (remainingMs: number) => void;
  onCancel: () => void;
}

export function ClockTimeEditor({ remainingMs, limitMs, onSave, onCancel }: ClockTimeEditorProps) {
  const [text, setText] = useState(() => formatClock(remainingMs));
  const [invalid, setInvalid] = useState(false);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = parseClock(text);
    if (parsed === null || parsed > limitMs) {
      setInvalid(true);
      return;
    }
    onSave(parsed);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Input
          aria-label="Time remaining"
          aria-invalid={invalid}
          aria-describedby={invalid ? "clock-time-error" : undefined}
          autoFocus
          inputMode="numeric"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setInvalid(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              onCancel();
            }
          }}
          className="h-14 min-w-0 flex-1 text-3xl text-obsidian tabular-nums"
        />
        <Button type="submit" className="h-14 touch-manipulation rounded-xl px-5 text-base">
          Set
        </Button>
        <Button
          type="button"
          variant="text"
          onClick={onCancel}
          className="h-14 touch-manipulation rounded-xl px-3 text-base"
        >
          Cancel
        </Button>
      </div>
      {invalid && (
        <p id="clock-time-error" role="alert" className="text-xs text-red-dark">
          Enter the time as m:ss, up to {formatClock(limitMs)}.
        </p>
      )}
    </form>
  );
}
