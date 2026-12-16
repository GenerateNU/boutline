"use client";

import EditOutlined from "@mui/icons-material/EditOutlined";
import { cn } from "cn";
import Link from "next/link";

import { Button } from "@/components/primitives/button";
import { Card, CardTitle } from "@/components/primitives/card";
import { Checkbox } from "@/components/primitives/checkbox";

interface EventRowEdit {
  href: string;
  selected: boolean;
  onSelectedChange: (selected: boolean) => void;
}

interface EventRowProps {
  title: string;
  // Set in edit mode. Links ignore the disabled fieldset, so the form leaves it unset while saving.
  edit?: EventRowEdit;
  errors: string[];
  // Labels of the required fields still empty on an unsent event.
  missing: string[];
}

function EventRow({ title, edit, errors, missing }: EventRowProps) {
  return (
    <li className="flex flex-col gap-1">
      <Card orientation="horizontal" className={cn("gap-2.5 py-3.5 pr-3", missing.length > 0 && "border-red-dark")}>
        {edit ? (
          <Checkbox
            checked={edit.selected}
            aria-label={`Select ${title}`}
            onCheckedChange={(checked) => edit.onSelectedChange(checked === true)}
          />
        ) : null}
        <CardTitle className="min-w-0 flex-1 truncate text-sm font-medium text-obsidian uppercase">{title}</CardTitle>
        {edit ? (
          <Button asChild variant="text" size="icon" className="-my-2 size-8 text-neutral-secondary">
            <Link href={edit.href} aria-label={`Edit ${title}`}>
              <EditOutlined aria-hidden />
            </Link>
          </Button>
        ) : null}
      </Card>
      {missing.length > 0 ? <p className="text-xs text-red-dark">Missing: {missing.join(", ")}</p> : null}
      {errors.length > 0 ? (
        <ul role="alert" className="flex flex-col gap-1 text-xs text-red-dark">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export { EventRow };
