import { cn } from "cn";
import AddOutlined from "@mui/icons-material/AddOutlined";

import { Button } from "@/components/primitives/button";
import { CardKind, RecordedCard } from "@/types/scoring";

import { CardButtons } from "./card-buttons";
import { CardSwatches } from "./card-swatches";

interface ScorePanelProps {
  name: string;
  team: string;
  score: number;
  cards: RecordedCard[];
  scoringClosed: boolean;
  // TODO: restore the referee gate once the fallback scorer is removed.
  // disabled: boolean;
  onTouch: () => void;
  onCard: (card: CardKind) => void;
}

export function ScorePanel({ name, team, score, cards, scoringClosed, /* disabled, */ onTouch, onCard }: ScorePanelProps) {
  return (
    <div
      className={cn(
        // min-w-0 lets the grid column shrink below a long name instead of overflowing.
        "flex min-w-0 flex-col items-center gap-4 rounded-lg border border-foreground px-3",
        scoringClosed ? "py-10" : "py-6",
      )}
    >
      <div className="flex w-full flex-col items-center gap-1 text-center">
        <p className="w-full text-sm font-medium break-words">{name}</p>
        <p className="w-full truncate text-xs text-muted-foreground">{team || "No club"}</p>
        <CardSwatches name={name} cards={cards} />
      </div>
      <output
        aria-label={`${name} score`}
        className={cn("font-medium tabular-nums", scoringClosed ? "text-9xl" : "text-8xl")}
      >
        {score}
      </output>
      {!scoringClosed && (
        <Button
          aria-label={`Touch ${name}`}
          // TODO: restore the referee gate once the fallback scorer is removed.
          // disabled={disabled}
          onClick={onTouch}
          className="h-32 w-full touch-manipulation rounded-xl [&_svg]:size-16"
        >
          <AddOutlined />
        </Button>
      )}
      {!scoringClosed && <CardButtons name={name} onCard={onCard} />}
    </div>
  );
}
