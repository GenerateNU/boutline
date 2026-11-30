import { cn } from "cn";

interface BoutTapHintProps {
  loading?: boolean;
  dismissed?: boolean;
}

// The skeleton keeps the hint, transparent, so its line is reserved and nothing shifts when the
// pool lands. The loaded hint fades in from `@starting-style` the moment it renders, and once
// dismissed fades out while its row closes, so no blank line is left under the grid.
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
