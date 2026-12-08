"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { markNavigated } from "@/lib/navigation-history";

function Tracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    markNavigated();
  }, [pathname, searchParams]);

  return null;
}

// useSearchParams opts its subtree into client-only rendering unless
// wrapped in Suspense; scoped here so it doesn't affect every page under
// the root layout.
function NavigationHistoryTracker() {
  return (
    <Suspense fallback={null}>
      <Tracker />
    </Suspense>
  );
}

export { NavigationHistoryTracker };
