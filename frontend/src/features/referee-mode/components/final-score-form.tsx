import { Button } from "@/components/primitives/button";
import { Input } from "@/components/primitives/input";
import { ModalFooter } from "@/components/primitives/modal";
import { useFinalScoreForm } from "../hooks/use-final-score-form";
import type { RefereedBout } from "../types/refereed-bout";

interface FinalScoreFormProps {
  bout: RefereedBout;
  onCancel: () => void;
  onSaved: () => void;
}

export function FinalScoreForm({ bout, onCancel, onSaved }: FinalScoreFormProps) {
  const { scores, setScore, saving, error, submit } = useFinalScoreForm(bout, onSaved);

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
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
