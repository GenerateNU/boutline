"use client";
import { Text } from "@/components/primitives/text";
import { useNow } from "@/lib/hooks/use-now";
import { formatUpdatedAgo } from "@/lib/updated-ago";

interface LastUpdatedProps {
  updatedAt: number | null;
  failing: boolean;
  className?: string;
}

function LastUpdated({ updatedAt, failing, className }: LastUpdatedProps) {
  const now = useNow();
  const elapsed = updatedAt === null || now === null ? 0 : now - updatedAt;
  const dateTime = updatedAt === null ? undefined : new Date(updatedAt).toISOString();

  return (
    <Text variant="caption" className={className}>
      <time dateTime={dateTime}>{formatUpdatedAgo(elapsed)}</time>
      {failing && <span className="text-destructive"> · Couldn&apos;t refresh</span>}
      {/* Always mounted, so the text change is announced */}
      <span className="sr-only" role="status">
        {failing ? "Live updates paused, retrying" : ""}
      </span>
    </Text>
  );
}

export { LastUpdated };
