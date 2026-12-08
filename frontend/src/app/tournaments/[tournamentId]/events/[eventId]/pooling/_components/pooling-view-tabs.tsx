"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { NavigationBar } from "@/components/primitives/navigation/navigation-bar";

import { poolingView } from "../_services/pooling-view";

// Read from the URL on the client, so the loading screen marks the same tab as the page.
export function PoolingViewTabs() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = poolingView(searchParams.get("view"));

  // Keeps whatever's already in the URL (search, filters), only toggling the view itself.
  function hrefFor(target: "pools" | "results") {
    const params = new URLSearchParams(searchParams);
    if (target === "pools") {
      params.delete("view");
    } else {
      params.set("view", target);
    }
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  return (
    <NavigationBar
      aria-label="Pooling view"
      surface="light"
      className="-mt-2"
      items={[
        { label: "Pools", href: hrefFor("pools"), active: view === "pools" },
        { label: "Pool Results", href: hrefFor("results"), active: view === "results" },
      ]}
    />
  );
}
