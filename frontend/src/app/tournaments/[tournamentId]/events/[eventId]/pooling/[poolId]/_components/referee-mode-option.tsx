import { cn } from "cn";

import { Button } from "@/components/primitives/button";

interface RefereeModeOptionProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  // Tapped once; the next tap confirms.
  armed: boolean;
  disabled: boolean;
  onTap: () => void;
}

// Arming slides a sleeve in from the right edge over the whole option, carrying the
// confirm message; disarming slides it back out to the right. It's a transition, so
// both directions come from one rule, and the option clips the sleeve while it's away.
export function RefereeModeOption({ icon, title, description, armed, disabled, onTap }: RefereeModeOptionProps) {
  return (
    <Button
      variant={null}
      size={null}
      disabled={disabled}
      onClick={onTap}
      className="relative flex w-full touch-manipulation items-center justify-start gap-3 overflow-hidden rounded-xl border border-outline p-4 text-left whitespace-normal transition-colors hover:bg-blue-lighter focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
    >
      <span className="text-blue [&_svg]:size-6">{icon}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-base font-semibold text-obsidian">{title}</span>
        <span aria-hidden={armed} className="text-sm text-neutral-secondary">
          {description}
        </span>
      </span>
      <span
        aria-hidden={!armed}
        className={cn(
          "absolute inset-0 flex flex-col justify-center gap-0.5 bg-blue px-4 text-white transition-[translate] duration-200 ease-in-out motion-reduce:transition-none",
          armed ? "translate-x-0" : "translate-x-full",
        )}
      >
        <span className="text-base font-semibold">Tap again to confirm</span>
        <span className="text-sm text-white/80">This can&apos;t be changed.</span>
      </span>
    </Button>
  );
}
