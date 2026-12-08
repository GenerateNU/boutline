"use client";

import { cn } from "cn";
import { useSearchParams } from "next/navigation";

import { Button } from "@/components/primitives/button";

interface EditModeRowSkeletonProps {
  addLabels?: string[];
  className?: string;
}

// A page's Add and Edit Mode buttons, disabled while it loads; `?edit=1` mirrors EditModeLink.
export function EditModeRowSkeleton({ addLabels = [], className }: EditModeRowSkeletonProps) {
  const editing = useSearchParams().get("edit") === "1";

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {!editing &&
        addLabels.map((label) => (
          <Button key={label} size="sm" disabled>
            {label}
          </Button>
        ))}
      <Button size="sm" variant={editing ? "filled" : "outline"} disabled>
        {editing ? "Exit Edit Mode" : "Edit Mode"}
      </Button>
    </div>
  );
}
