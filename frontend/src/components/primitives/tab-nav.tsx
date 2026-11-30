"use client";

import { cn } from "cn";
import { usePathname } from "next/navigation";

import { NavigationBar } from "@/components/primitives/navigation/navigation-bar";
import { useEntrance } from "@/lib/hooks/use-entrance";

// On phones the row drops in from under the global nav. The clip tracks the slide, so it seems
// to come out from under the nav rather than over it; the negative bottom inset leaves room for
// its shadow.
const ROW_ENTRANCE =
  "max-lg:motion-safe:transition-[opacity,translate,clip-path] max-lg:motion-safe:duration-250 max-lg:motion-safe:ease-in-out max-lg:motion-safe:[clip-path:inset(0_0_-1rem_0)] max-lg:motion-safe:starting:-translate-y-full max-lg:motion-safe:starting:opacity-0 max-lg:motion-safe:starting:[clip-path:inset(100%_0_-1rem_0)]";

// `segment` is a child directory of the layout rendering this nav; null is that layout's own page.
interface Tab {
  label: string;
  segment: string | null;
}

interface TabNavProps {
  label: string;
  basePath: string;
  tabs: Tab[];
}

function TabNav({ label, basePath, tabs }: TabNavProps) {
  const pathname = usePathname();
  const root = basePath.replace(/\/+$/, "");
  // The loading screen and the layout each draw this row, so it enters once per level, not per copy.
  const entrance = useEntrance(root || "/");

  return (
    // From lg up the row sits inside the global navbar, right of its blade and clear of the
    // logout button. That needs no positioned ancestor between <body> and this nav.
    <div
      className={cn(
        "bg-obsidian shadow-md lg:absolute lg:top-0 lg:right-16 lg:left-80 lg:h-10 lg:shadow-none",
        entrance && ROW_ENTRANCE,
      )}
    >
      <NavigationBar
        aria-label={label}
        entrance={entrance}
        className="mx-auto max-w-mobile rounded-none lg:h-full lg:max-w-none"
        items={tabs.map(({ label, segment }) => {
          const href = segment ? `${root}/${segment}` : basePath;
          // Matched on the URL rather than the layout segment, so a loading screen
          // drawn above the layout marks the same tab.
          const active = segment
            ? pathname === href || pathname.startsWith(`${href}/`)
            : pathname === (root || "/");
          // Tabs replace history so Back leaves the page; going up from a nested page (an event to Events) pushes.
          return { label, href, active, replace: !(active && pathname !== href) };
        })}
      />
    </div>
  );
}

export { TabNav };
