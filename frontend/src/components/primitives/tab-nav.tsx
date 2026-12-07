"use client";

import { usePathname } from "next/navigation";

import { TabBar } from "@/components/primitives/tab-bar";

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

  return (
    <TabBar
      label={label}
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
  );
}

export { TabNav };
