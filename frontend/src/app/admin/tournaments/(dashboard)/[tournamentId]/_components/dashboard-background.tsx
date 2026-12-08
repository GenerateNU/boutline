"use client";

import { useSelectedLayoutSegments } from "next/navigation";

import { Background, type BackgroundVersion } from "@/components/primitives/background";

// Keyed by tab segment; the Fencers tab is the index page, so it has none.
const TAB_BACKGROUNDS: Record<string, BackgroundVersion> = { fencers: 8, referees: 8, events: 6, settings: 6 };

export function DashboardBackground() {
  const [tab = "fencers", ...rest] = useSelectedLayoutSegments();
  const version = TAB_BACKGROUNDS[tab];
  // Pages inside a tab, like an event's, draw their own pattern.
  if (!version || rest.length > 0) {
    return null;
  }
  // The patterns are drawn for a 396px-wide frame; scaled up from the top to fill a 480px screen.
  return <Background version={version} className="origin-top scale-121 opacity-25" />;
}
