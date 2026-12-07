import { Button } from "@/components/primitives/button";
import { ConfirmSleeve } from "@/components/primitives/confirm-sleeve";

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
      className="relative flex w-full touch-manipulation items-center justify-start gap-3 overflow-hidden rounded-xl border border-outline p-4 text-left whitespace-normal transition-colors hover:bg-blue-lighter focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
    >
      <span className="text-blue [&_svg]:size-6">{icon}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-base font-semibold text-obsidian">{title}</span>
        <span aria-hidden={armed} className="text-sm text-neutral-secondary">
          {description}
        </span>
      </span>
      <ConfirmSleeve armed={armed} title="Tap again to confirm" detail="This can't be changed." />
    </Button>
  );
}
