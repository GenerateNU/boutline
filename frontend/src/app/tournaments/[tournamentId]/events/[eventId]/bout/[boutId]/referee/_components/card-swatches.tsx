import { cn } from "cn";

import { RecordedCard } from "@/types/scoring";

import { KIND_LABELS } from "./card-labels";

interface CardSwatchesProps {
  name: string;
  cards: RecordedCard[];
}

const SWATCH_COLORS: Record<RecordedCard, string> = {
  yellow: "bg-yellow",
  red: "bg-red",
  yellow_red: "bg-[linear-gradient(135deg,var(--yellow)_50%,var(--red)_50%)]",
};

// The row keeps its height with no cards, so a first card doesn't push the panel down.
export function CardSwatches({ name, cards }: CardSwatchesProps) {
  return (
    <div className="flex h-4 items-center">
      {cards.length > 0 && (
        <ul aria-label={`${name} cards`} className="flex gap-1">
          {cards.map((card, index) => (
            <li key={index} aria-label={KIND_LABELS[card]} className={cn("h-4 w-3 rounded-sm", SWATCH_COLORS[card])} />
          ))}
        </ul>
      )}
    </div>
  );
}
