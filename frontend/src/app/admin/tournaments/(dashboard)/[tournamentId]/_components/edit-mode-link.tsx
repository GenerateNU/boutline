import Link from "next/link";

import { Button } from "@/components/primitives/button";

interface EditModeLinkProps {
  editing: boolean;
  path: string;
  searchParams?: Record<string, string | string[] | undefined>;
  className?: string;
}

export function EditModeLink({ editing, path, searchParams = {}, className }: EditModeLinkProps) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key !== "edit" && typeof value === "string") {
      params.set(key, value);
    }
  }
  if (!editing) {
    params.set("edit", "1");
  }

  return (
    <Button asChild size="sm" variant={editing ? "filled" : "outline"} fromDisabled className={className}>
      <Link href={params.size > 0 ? `${path}?${params}` : path}>{editing ? "Exit Edit Mode" : "Edit Mode"}</Link>
    </Button>
  );
}
