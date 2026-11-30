import { Button } from "@/components/primitives/button";
import { CardKind } from "@/types/scoring";

interface CardButtonsProps {
  name: string;
  onCard: (card: CardKind) => void;
}

export function CardButtons({ name, onCard }: CardButtonsProps) {
  return (
    <div className="grid w-full grid-cols-2 gap-2">
      <Button
        aria-label={`Yellow card ${name}`}
        onClick={() => onCard("yellow")}
        className="h-12 touch-manipulation rounded-xl bg-yellow text-charcoal hover:bg-yellow/80"
      >
        Yellow
      </Button>
      <Button
        aria-label={`Red card ${name}`}
        onClick={() => onCard("red")}
        className="h-12 touch-manipulation rounded-xl bg-red text-white hover:bg-red-dark"
      >
        Red
      </Button>
    </div>
  );
}
