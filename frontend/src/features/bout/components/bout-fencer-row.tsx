import { cn } from "cn";

interface BoutFencerRowProps {
  name: string;
  team: string;
  score: number | null;
  result: "V" | "D" | null;
}

export function BoutFencerRow({ name, team, score, result }: BoutFencerRowProps) {
  const won = result === "V";

  return (
    <div className={cn("flex items-center gap-3 rounded-md p-3", won ? "bg-green-light" : "bg-surface")}>
      {result && (
        <span
          className={cn(
            "flex size-6 items-center justify-center rounded-[4px] text-xs font-semibold text-white",
            won ? "bg-green" : "bg-neutral-muted",
          )}
        >
          {result}
        </span>
      )}
      <div className="flex-1">
        <p className="text-base font-medium">{name}</p>
        <p className="text-xs text-neutral-secondary">{team}</p>
      </div>
      <span className={cn("text-xl font-semibold", won ? "text-green-dark" : "text-neutral-secondary")}>
        {score ?? "–"}
      </span>
    </div>
  );
}
