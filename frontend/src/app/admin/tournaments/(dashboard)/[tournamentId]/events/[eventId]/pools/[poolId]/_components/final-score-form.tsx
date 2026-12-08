import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Input } from "@/components/primitives/input";
import { ModalFooter } from "@/components/primitives/modal";
import type { PoolBoutDetail } from "@/features/pool/types/pool-bout-detail";
import { errorMessage } from "@/utils/error-message";

import { recordBoutResult } from "../_services/referee-bout";

interface FinalScoreFormProps {
  detail: PoolBoutDetail;
  onCancel: () => void;
  onSaved: () => void;
}

export function FinalScoreForm({ detail, onCancel, onSaved }: FinalScoreFormProps) {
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
      await recordBoutResult(detail.id, detail.status, [first, second]);
      onSaved();
    } catch (caught) {
      setError(errorMessage(caught));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        {detail.sides.map((side, index) => (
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
