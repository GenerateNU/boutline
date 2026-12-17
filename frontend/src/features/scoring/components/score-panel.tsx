import { cn } from "cn";
import AddOutlined from "@mui/icons-material/AddOutlined";

import { Button } from "@/components/primitives/button";
import { Tag } from "@/components/primitives/tag";
import { HISTORY_KIND_LABELS } from "@/features/scoring/lib/scoring-history";
import { CardKind, RecordedCard } from "@/features/scoring/types/scoring";

const SWATCH_COLORS: Record<RecordedCard, string> = {
  yellow: "bg-yellow",
  red: "bg-red",
  yellow_red: "bg-[linear-gradient(135deg,var(--yellow)_50%,var(--red)_50%)]",
};

interface ScorePanelProps {
  name: string;
  team: string;
  score: number;
  cards: RecordedCard[];
  scoringClosed: boolean;
  advantage: boolean;
  // TODO: restore the referee gate once the fallback scorer is removed.
  // disabled: boolean;
  onTouch: () => void;
  onCard: (card: CardKind) => void;
}

export function ScorePanel({ name, team, score, cards, scoringClosed, advantage, /* disabled, */ onTouch, onCard }: ScorePanelProps) {
  return (
    <div
      className={cn(
        // min-w-0 lets the grid column shrink below a long name instead of overflowing.
        "flex min-w-0 flex-col items-center gap-4 rounded-[12px] border border-outline bg-card px-3 shadow-sm",
        scoringClosed ? "py-10" : "py-6",
      )}
    >
      <div className="flex w-full flex-col items-center gap-1 text-center">
        <p className="w-full text-base font-semibold break-words text-obsidian uppercase">{name}</p>
        <p className="w-full truncate text-xs text-neutral-secondary uppercase">{team || "No club"}</p>
        <div className="flex h-6 items-center gap-2">
          {advantage && <Tag>Advantage</Tag>}
          {cards.length > 0 && (
            <ul aria-label={`${name} cards`} className="flex gap-1">
              {cards.map((card, index) => (
                <li
                  key={index}
                  aria-label={HISTORY_KIND_LABELS[card]}
                  className={cn("h-4 w-3 rounded-sm", SWATCH_COLORS[card])}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
      <output
        aria-label={`${name} score`}
        className={cn("font-semibold text-obsidian tabular-nums", scoringClosed ? "text-8xl min-[380px]:text-9xl" : "text-8xl")}
      >
        {score}
      </output>
      {!scoringClosed && (
        <>
          <Button
            aria-label={`Touch ${name}`}
            // TODO: restore the referee gate once the fallback scorer is removed.
            // disabled={disabled}
            onClick={onTouch}
            className="h-32 w-full touch-manipulation rounded-xl [&_svg]:size-16"
          >
            <AddOutlined />
          </Button>
          <div className="grid w-full grid-cols-2 gap-2">
            <Button
              aria-label={`Yellow card ${name}`}
              onClick={() => onCard("yellow")}
              className="h-12 touch-manipulation rounded-xl px-1 bg-yellow text-charcoal hover:bg-yellow/80"
            >
              Yellow
            </Button>
            <Button
              aria-label={`Red card ${name}`}
              onClick={() => onCard("red")}
              className="h-12 touch-manipulation rounded-xl px-1 bg-red text-white hover:bg-red-dark"
            >
              Red
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
