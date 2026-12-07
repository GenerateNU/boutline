"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { NavigationBar } from "@/components/primitives/navigation/navigation-bar";
import { PINNED_TABS, pinnedTab } from "@/features/pinning/services/pinned-tab";

// Read from the URL on the client, and keeps the page's tournament and Back target on every tab.
export function PinnedTabNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = pinnedTab(searchParams.get("tab"));

  return (
    <NavigationBar
      aria-label="Pinned items"
      surface="light"
      className="lg:*:flex-none lg:*:px-4"
      items={PINNED_TABS.map(({ tab, label }) => {
        const params = new URLSearchParams(searchParams);
        if (tab === "all") {
          params.delete("tab");
        } else {
          params.set("tab", tab);
        }
        const query = params.toString();
        return { label, href: query ? `${pathname}?${query}` : pathname, active: tab === current, replace: true };
      })}
    />
  );
}
