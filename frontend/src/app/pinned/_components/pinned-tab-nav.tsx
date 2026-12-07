"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { NavigationBar } from "@/components/primitives/navigation/navigation-bar";
import { PINNED_TABS, PinnedTab, pinnedTab } from "@/features/pinning/services/pinned-tab";

// Keeps the page's tournament and Back target on every tab.
function pinnedTabHref(pathname: string, searchParams: URLSearchParams, tab: PinnedTab) {
  const params = new URLSearchParams(searchParams);
  if (tab === "all") {
    params.delete("tab");
  } else {
    params.set("tab", tab);
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

// Read from the URL on the client, so the tab marked current always matches the address.
export function PinnedTabNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = pinnedTab(searchParams.get("tab"));
  const items = PINNED_TABS.map(({ tab, label }) => ({
    label,
    href: pinnedTabHref(pathname, searchParams, tab),
    active: tab === current,
    replace: true,
  }));

  return (
    <NavigationBar aria-label="Pinned items" surface="light" className="lg:*:flex-none lg:*:px-4" items={items} />
  );
}
