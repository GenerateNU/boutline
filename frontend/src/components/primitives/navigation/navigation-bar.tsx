import { cn } from "cn";

import {
  NavigationItem,
  type NavigationSurface,
} from "@/components/primitives/navigation/navigation-item";

const TAB_STAGGER_MS = 60;

// Laptop tabs fade in left to right. Transitions from @starting-style rather than keyframes,
// so nothing replays once a tab is on screen; colour keeps its quick, undelayed hover timing.
// A tab focused mid-stagger would still be invisible, so focus cuts its entrance short.
const TAB_ENTRANCE =
  "lg:motion-safe:transition-[color,opacity,translate] lg:motion-safe:duration-[150ms,300ms,300ms] lg:motion-safe:delay-[0ms,var(--tab-delay),var(--tab-delay)] lg:motion-safe:ease-in-out lg:motion-safe:starting:-translate-x-2 lg:motion-safe:starting:opacity-0 lg:focus-visible:transition-none";
const INDICATOR_ENTRANCE =
  "lg:motion-safe:transition-[left,right,opacity,translate] lg:motion-safe:delay-[0ms,0ms,var(--tab-delay),var(--tab-delay)] lg:motion-safe:starting:-translate-x-2 lg:motion-safe:starting:opacity-0";

function tabDelay(index: number) {
  return { "--tab-delay": `${index * TAB_STAGGER_MS}ms` } as React.CSSProperties;
}

interface NavigationBarItem {
  label: string;
  href: string;
  active?: boolean;
  replace?: boolean;
}

interface NavigationBarProps extends React.ComponentProps<"nav"> {
  items: NavigationBarItem[];
  surface?: NavigationSurface;
  entrance?: boolean;
}

function NavigationBar({
  items,
  surface = "dark",
  entrance = false,
  className,
  ...props
}: NavigationBarProps) {
  const activeIndex = items.findIndex(({ active }) => active);

  return (
    <nav
      data-slot="navigation-bar"
      className={cn(
        "relative flex",
        surface === "light" ? "border-b border-outline" : "rounded-xl bg-obsidian",
        className,
      )}
      {...props}
    >
      {items.map(({ label, href, active, replace }, index) => (
        <NavigationItem
          key={label}
          label={label}
          href={href}
          active={active}
          replace={replace}
          surface={surface}
          className={entrance ? TAB_ENTRANCE : undefined}
          style={entrance ? tabDelay(index) : undefined}
        />
      ))}
      {/* One indicator anchored to the active tab, so it slides along when the anchor moves to another. */}
      {surface === "dark" && activeIndex !== -1 && (
        <span
          aria-hidden
          data-slot="navigation-indicator"
          className={cn(
            "absolute right-[anchor(right)] bottom-2 left-[anchor(left)] hidden h-0.75 rounded-t-sm bg-accent-green [position-anchor:--active-tab] supports-[anchor-name:--a]:block motion-safe:transition-[left,right] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.65,0,0.35,1)]",
            entrance && INDICATOR_ENTRANCE,
          )}
          style={entrance ? tabDelay(activeIndex) : undefined}
        />
      )}
    </nav>
  );
}

export { NavigationBar };
export type { NavigationBarItem };
