import { cn } from "cn";

interface BoutTapHintProps {
  loading?: boolean;
  dismissed?: boolean;
}

export function BoutTapHint({ loading, dismissed }: BoutTapHintProps) {
  const visible = !loading && !dismissed;

  return (
    <p
      aria-hidden={!visible || undefined}
      className={cn(
        "grid text-center text-xs text-neutral-secondary transition-[grid-template-rows,opacity] duration-300 ease-in-out starting:opacity-0 motion-reduce:transition-opacity",
        dismissed ? "grid-rows-[0fr]" : "grid-rows-[1fr]",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      <span className="overflow-hidden pt-3">Tap a square to see its bout</span>
    </p>
  );
}
