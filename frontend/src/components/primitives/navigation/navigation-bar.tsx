"use client";

import { cn } from "cn";
import { useEffect, useRef } from "react";

import {
  NavigationItem,
  type NavigationSurface,
} from "@/components/primitives/navigation/navigation-item";
import { useScrollEdges } from "@/lib/hooks/use-scroll-edges";

// Own anchor names, so a light bar under the dark one doesn't grab its tab.
const INDICATORS: Record<NavigationSurface, string> = {
  dark: "bottom-2 h-0.75 [position-anchor:--active-tab]",
  light: "bottom-0 h-0.5 [position-anchor:--active-subtab]",
};

interface NavigationBarItem {
  label: string;
  href: string;
  active?: boolean;
  replace?: boolean;
}

interface NavigationBarProps extends React.ComponentProps<"nav"> {
  items: NavigationBarItem[];
  surface?: NavigationSurface;
}

function NavigationBar({ items, surface = "dark", className, ...props }: NavigationBarProps) {
  const activeIndex = items.findIndex(({ active }) => active);
  const navRef = useRef<HTMLElement>(null);
  const { canScrollLeft, canScrollRight } = useScrollEdges(navRef);

  // A light row too wide for the screen scrolls, so keep the active tab in view.
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (surface !== "light" || !nav || !active) {
      return;
    }
    nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, [surface, activeIndex]);

  return (
    <nav
      ref={navRef}
      data-slot="navigation-bar"
      className={cn(
        "relative flex",
        // Light tabs scroll sideways when they don't fit, fading the edge with more. From lg
        // they shrink to their labels, and the hairline stops at the last one.
        surface === "light"
          ? cn(
              "gap-3 overflow-x-auto scroll-smooth border-b border-outline [scrollbar-width:none] lg:w-fit lg:gap-0 lg:*:flex-none lg:*:px-4",
              canScrollLeft && "mask-l-from-[calc(100%-2.5rem)]",
              canScrollRight && "mask-r-from-[calc(100%-2.5rem)]",
            )
          : "rounded-xl bg-obsidian",
        className,
      )}
      {...props}
    >
      {items.map(({ label, href, active, replace }) => (
        <NavigationItem
          key={label}
          label={label}
          href={href}
          active={active}
          replace={replace}
          surface={surface}
        />
      ))}
      {/* One indicator anchored to the active tab, so it slides along when the anchor moves to another. */}
      {activeIndex !== -1 && (
        <span
          aria-hidden
          data-slot="navigation-indicator"
          className={cn(
            "absolute right-[anchor(right)] left-[anchor(left)] hidden rounded-t-sm bg-accent-green supports-[anchor-name:--a]:block motion-safe:transition-[left,right] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.65,0,0.35,1)]",
            INDICATORS[surface],
          )}
        />
      )}
    </nav>
  );
}

export { NavigationBar };
export type { NavigationBarItem };
