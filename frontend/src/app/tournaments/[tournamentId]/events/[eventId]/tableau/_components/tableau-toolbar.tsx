"use client";

import AccountTreeOutlined from "@mui/icons-material/AccountTreeOutlined";
import CancelOutlined from "@mui/icons-material/CancelOutlined";
import ListOutlined from "@mui/icons-material/ListOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import { ReactNode } from "react";

import { Button } from "@/components/primitives/button";
import { IconSwap } from "@/components/primitives/icon-swap";
import { Input } from "@/components/primitives/input";

export type TableauViewMode = "bracket" | "list";

// The tableau loading screen parks its search and view under these, so they carry over.
export function tableauDraftKeys(eventId: string) {
  return { query: `tableau-query:${eventId}`, view: `tableau-view:${eventId}` };
}

interface TableauToolbarProps {
  query: string;
  onQueryChange: (query: string) => void;
  view: TableauViewMode;
  onViewChange: (view: TableauViewMode) => void;
  // The loading screen shimmers here: an undrawn tableau offers no pin, and it can't tell yet.
  pin: ReactNode;
}

export function TableauToolbar({ query, onQueryChange, view, onViewChange, pin }: TableauToolbarProps) {
  return (
    <div className="flex max-w-[calc(var(--container-mobile)-2rem)] items-center gap-3">
      <label className="flex h-11.5 min-w-0 flex-1 items-center gap-2 rounded-[12px] border border-outline bg-background px-4 shadow-sm">
        <Input
          type="text"
          aria-label="Search fencers or clubs"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Enter search text"
          className="h-auto min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 placeholder:text-neutral-secondary focus-visible:ring-0"
        />
        <IconSwap
          active={query !== ""}
          icon={
            <SearchOutlined
              aria-hidden
              className="size-5 text-neutral-secondary"
            />
          }
          activeIcon={
            <Button
              variant="text"
              size="icon"
              className="size-6 text-neutral-secondary [&_svg]:size-5"
              aria-label="Clear search"
              onClick={() => onQueryChange("")}
            >
              <CancelOutlined aria-hidden />
            </Button>
          }
        />
      </label>
      <Button
        variant="outline"
        size="icon"
        className="size-11.5 rounded-[12px] border-outline text-neutral-secondary hover:bg-muted [&_svg]:size-6"
        aria-label={view === "bracket" ? "Show as list" : "Show as bracket"}
        onClick={() => onViewChange(view === "bracket" ? "list" : "bracket")}
      >
        <IconSwap
          active={view === "list"}
          icon={<ListOutlined />}
          // The glyph's two right-hand boxes pull its weight up and right of its box's centre.
          activeIcon={<AccountTreeOutlined className="-translate-x-px translate-y-px" />}
        />
      </Button>
      {pin}
    </div>
  );
}
