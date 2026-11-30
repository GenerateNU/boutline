import { cn } from "cn";

interface BoutTapHintProps {
  loading?: boolean;
}

// The skeleton keeps the hint, transparent, so its line is reserved and nothing shifts when the
// pool lands. The loaded hint fades in from `@starting-style` the moment it renders.
export function BoutTapHint({ loading }: BoutTapHintProps) {
  return (
    <p
      aria-hidden={loading || undefined}
      className={cn(
        "text-center text-xs text-neutral-secondary",
        loading ? "opacity-0" : "opacity-100 transition-opacity duration-300 ease-in-out starting:opacity-0",
      )}
    >
      Tap a square to see its bout
    </p>
  );
}
