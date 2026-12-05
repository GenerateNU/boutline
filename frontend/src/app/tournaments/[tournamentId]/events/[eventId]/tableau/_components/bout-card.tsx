import ArrowForwardOutlined from "@mui/icons-material/ArrowForwardOutlined";
import { cn } from "cn";

import type { TableauBout } from "../../_types/tableau";
import { BracketFencerRow } from "./bracket-fencer-row";
import { pillTones } from "./bout-pill-tones";

interface BoutCardProps {
  bout: TableauBout;
  title: string;
  nextLabel?: string;
}

function BoutCard({ bout, title, nextLabel }: BoutCardProps) {
  const live = bout.status === "active";
  const [topTone, bottomTone] = pillTones(bout);
  const muted = bout.status === "upcoming";

  return (
    <div
      className={cn(
        "rounded-lg bg-card px-3 shadow-md",
        live ? "border-[1.5px] border-accent-green" : "border border-outline",
      )}
    >
      {live && <span className="sr-only">Live</span>}
      <p className="flex h-8 items-center justify-center border-b border-outline text-[11px] text-neutral-secondary">
        {title}
      </p>
      <div className="flex h-13 border-b border-outline">
        <BracketFencerRow
          fencer={bout.top}
          score={bout.topScore}
          pillTone={topTone}
          muted={muted}
        />
      </div>
      <div className={cn("flex h-13", nextLabel && "border-b border-outline")}>
        <BracketFencerRow
          fencer={bout.bottom}
          score={bout.bottomScore}
          pillTone={bottomTone}
          muted={muted}
        />
      </div>
      {nextLabel && (
        <p className="flex h-8 items-center gap-1 text-xs text-neutral-secondary">
          Winner <ArrowForwardOutlined aria-hidden className="size-3" />{" "}
          {nextLabel}
        </p>
      )}
    </div>
  );
}

export { BoutCard };
