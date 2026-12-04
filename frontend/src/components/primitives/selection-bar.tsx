"use client";

import CloseOutlined from "@mui/icons-material/CloseOutlined";
import { useState } from "react";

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
  const [height, setHeight] = useState(0);

  // The panel floats over the page, so a spacer of its height lets the last rows scroll clear of it.
  function measure(panel: HTMLDivElement) {
    const observer = new ResizeObserver(() => setHeight(panel.offsetHeight));
    observer.observe(panel);
    return () => observer.disconnect();
  }

  return (
    <>
      <div aria-hidden style={{ height }} />
      <div
        ref={measure}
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
    </>
  );
}

export { SelectionBar };
