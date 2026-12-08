"use client";

import { useSelectedLayoutSegment } from "next/navigation";

import { Background } from "@/components/primitives/background";

// Only the Fencers tab has the pattern behind the dashboard.
export function FencersBackground() {
  if (useSelectedLayoutSegment() !== "fencers") {
    return null;
  }
  return <Background version={6} className="opacity-50" />;
}
