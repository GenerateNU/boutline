import { cn } from "cn";

import { CardKind } from "@/types/scoring";

import { KIND_LABELS } from "./card-labels";

interface CardSwatchesProps {
  name: string;
  cards: CardKind[];
}

export function CardSwatches({ name, cards }: CardSwatchesProps) {
  if (cards.length === 0) {
    return null;
  }
  return (
    <ul aria-label={`${name} cards`} className="flex gap-1">
      {cards.map((card, index) => (
        <li
          key={index}
          aria-label={KIND_LABELS[card]}
          className={cn("h-4 w-3 rounded-sm", card === "yellow" ? "bg-yellow" : "bg-red")}
        />
      ))}
    </ul>
  );
}
