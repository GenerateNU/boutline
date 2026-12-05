"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { NavigationBar } from "@/components/primitives/navigation/navigation-bar";

import { poolsView } from "../_services/pools-view";

// Read from the URL on the client, so the loading screen marks the same tab as the page.
export function PoolsViewTabs() {
  const pathname = usePathname();
  const view = poolsView(useSearchParams().get("view"));

  return (
    <NavigationBar
      aria-label="Pools view"
      surface="light"
      className="lg:*:flex-none lg:*:px-4"
      items={[
        { label: "Pools", href: pathname, active: view === "pools" },
        { label: "Pool Results", href: `${pathname}?view=results`, active: view === "results" },
      ]}
    />
  );
}
