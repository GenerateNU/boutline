import { useState } from "react";

import { errorMessage } from "@/lib/error-message";

import { recordBoutResult } from "../services/referee-bout";
import type { RefereedBout } from "../types/refereed-bout";

export function useFinalScoreForm(bout: RefereedBout, onSaved: () => void) {
  const [scores, setScores] = useState<[string, string]>(["", ""]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function setScore(index: number, value: string) {
    setScores((current) => (index === 0 ? [value, current[1]] : [current[0], value]));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const [first, second] = scores.map((score) => (/^\d+$/.test(score.trim()) ? Number(score) : null));
    if (first === null || second === null) {
      setError("Enter both fencers' scores.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await recordBoutResult(bout.id, bout.status, [first, second]);
      onSaved();
    } catch (caught) {
      setError(errorMessage(caught));
      setSaving(false);
    }
  }

  return { scores, setScore, saving, error, submit };
}
