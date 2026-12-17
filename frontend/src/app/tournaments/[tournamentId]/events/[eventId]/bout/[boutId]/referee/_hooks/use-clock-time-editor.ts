import { useState } from "react";

import { formatClock, parseClock } from "../_components/clock-format";

export function useClockTimeEditor(remainingMs: number, limitMs: number, onSave: (remainingMs: number) => void) {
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

  function changeText(next: string) {
    setText(next);
    setInvalid(false);
  }

  return { text, invalid, submit, changeText };
}
