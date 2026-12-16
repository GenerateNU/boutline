import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Input } from "@/components/primitives/input";
import { ModalFooter } from "@/components/primitives/modal";
import { AutofillButton } from "@/features/demo/components/autofill-button";
import { errorMessage } from "@/lib/error-message";

import { recordBoutResult } from "@/services/referee-mode/referee-bout";
import type { RefereedBout } from "@/types/refereed-bout";

interface FinalScoreFormProps {
  bout: RefereedBout;
  onCancel: () => void;
  onSaved: () => void;
}

export function FinalScoreForm({ bout, onCancel, onSaved }: FinalScoreFormProps) {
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

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <AutofillButton className="self-end" onAutofill={() => setScores(["5", "3"])} />
      <div className="grid grid-cols-2 gap-3">
        {bout.sides.map((side, index) => (
          <label key={side.competitorId} className="flex min-w-0 flex-col gap-1 text-sm font-medium">
            <span className="truncate">{side.name}</span>
            <Input
              inputMode="numeric"
              value={scores[index]}
              onChange={(event) => setScore(index, event.target.value)}
              className="h-14 text-center text-3xl tabular-nums"
            />
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <ModalFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save result"}
        </Button>
      </ModalFooter>
    </form>
  );
}
