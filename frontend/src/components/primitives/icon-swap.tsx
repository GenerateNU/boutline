import { cn } from "cn";

const SLOT_CLASS = "flex items-center justify-center transition-[opacity,scale,filter] ease-in-out";
const SHOWN_CLASS = "scale-100 opacity-100 blur-none duration-150";
// Under reduced motion the icons only fade and blur, so the swap still shows without the resize.
const HIDDEN_CLASS = "scale-50 opacity-0 blur-xs duration-100 motion-reduce:scale-100";

interface IconSwapProps {
  active: boolean;
  icon: React.ReactNode;
  activeIcon: React.ReactNode;
  className?: string;
}

// Both icons stay mounted in one grid cell so a change crossfades in place: the leaving one
// shrinks out as the arriving one grows in, a little slower since entrances outlast exits.
// The blur melts the moment both glyphs overlap, so it reads as one icon changing.
// The hidden one is inert, so a control swapped out (a clear button) can't be focused.
function IconSwap({ active, icon, activeIcon, className }: IconSwapProps) {
  return (
    <span data-slot="icon-swap" className={cn("grid *:col-start-1 *:row-start-1", className)}>
      <span
        inert={active}
        aria-hidden={active || undefined}
        className={cn(SLOT_CLASS, active ? HIDDEN_CLASS : SHOWN_CLASS)}
      >
        {icon}
      </span>
      <span
        inert={!active}
        aria-hidden={!active || undefined}
        className={cn(SLOT_CLASS, active ? SHOWN_CLASS : HIDDEN_CLASS)}
      >
        {activeIcon}
      </span>
    </span>
  );
}

export { IconSwap };
