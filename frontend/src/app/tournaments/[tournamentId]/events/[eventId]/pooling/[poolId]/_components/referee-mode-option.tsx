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

export function RefereeModeOption({ icon, title, description, armed, disabled, onTap }: RefereeModeOptionProps) {
  return (
    <Button
      variant={null}
      size={null}
      disabled={disabled}
      onClick={onTap}
      className={cn(
        "flex w-full touch-manipulation items-center justify-start gap-3 rounded-xl border p-4 text-left whitespace-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        armed ? "border-blue bg-blue-lighter" : "border-outline hover:bg-blue-lighter",
      )}
    >
      <span className="text-blue [&_svg]:size-6">{icon}</span>
      <span className="flex flex-col gap-0.5">
        <span className="text-base font-semibold text-obsidian">{title}</span>
        <span className={cn("text-sm", armed ? "font-semibold text-blue" : "text-neutral-secondary")}>
          {armed ? "Tap again to confirm. This can't be changed." : description}
        </span>
      </span>
    </Button>
  );
}
