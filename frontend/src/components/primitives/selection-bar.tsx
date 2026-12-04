import CloseOutlined from "@mui/icons-material/CloseOutlined";

import { Button } from "@/components/primitives/button";

interface SelectionBarProps {
  count: number;
  onClear: () => void;
  // The actions for what's selected, as Buttons.
  children: React.ReactNode;
}

// A panel docked to the bottom of the screen while edit mode has a selection, so its
// actions stay in reach however long the list is. Actions sit two to a row; an odd
// last one takes the full width.
function SelectionBar({ count, onClear, children }: SelectionBarProps) {
  return (
    <div
      role="region"
      aria-label="Selection"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-mobile flex-col gap-4 rounded-t-xl border border-b-0 border-outline bg-background p-4 text-obsidian shadow-md"
    >
      <div className="flex items-center justify-between">
        <p className="text-lg font-medium">{count} selected</p>
        <Button type="button" variant="text" size="icon" aria-label="Clear" className="-m-2 size-8" onClick={onClear}>
          <CloseOutlined aria-hidden />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 [&>*:last-child:nth-child(odd)]:col-span-2">{children}</div>
    </div>
  );
}

export { SelectionBar };
