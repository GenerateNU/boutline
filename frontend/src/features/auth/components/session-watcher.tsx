"use client";

import { useSessionWatcher } from "@/features/auth/hooks/use-session-watcher";

// Signs the user out when their session dies, whether mid-request or while the tab sat idle.
export function SessionWatcher() {
  useSessionWatcher();
  return null;
}
