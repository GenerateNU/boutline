"use client";

import { LoadError } from "@/features/event/components/load-error";

interface EventDashboardErrorProps {
  error: Error & { digest?: string };
  retry: () => void;
}

// Below the layout, so the header and tabs stay usable and Try again re-fetches only the tab.
export default function EventDashboardError({ retry }: EventDashboardErrorProps) {
  return <LoadError message="This tab couldn't load." onRetry={retry} />;
}
