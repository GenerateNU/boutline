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
        "pt-3 text-center text-xs lg:hidden text-neutral-secondary transition-opacity duration-300 ease-in-out starting:opacity-0",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      Tap a square to see its bout
    </p>
  );
}
