import { cn } from "cn";

import { Text } from "@/components/primitives/text";

interface BoutEmptyPanelProps {
  visible: boolean;
}

// Laptops only: holds the bout column while no bout is picked
export function BoutEmptyPanel({ visible }: BoutEmptyPanelProps) {
  return (
    <div
      inert={!visible}
      aria-hidden={!visible || undefined}
      className={cn(
        "hidden h-full flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-outline bg-card p-6 text-center transition-opacity ease-in-out lg:flex",
        visible ? "opacity-100 delay-150 duration-200" : "absolute inset-0 opacity-0 duration-150",
      )}
    >
      <Text as="h2" variant="subtitle">
        No bout picked
      </Text>
      <Text variant="muted">Pick a square to see its bout.</Text>
    </div>
  );
}
