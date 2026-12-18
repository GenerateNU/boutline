import ArrowForwardOutlined from "@mui/icons-material/ArrowForwardOutlined";
import { cn } from "cn";

import { TableauBout } from "@/features/tableau/types/tableau";
import { BoutAuditDialog } from "./bout-audit-dialog";
import { BracketFencerRow } from "./bracket-fencer-row";
import { pillTones } from "./bout-pill-tones";

interface BoutCardProps {
  bout: TableauBout;
  title: string;
  // The score history modal opens only when a round name is given.
  roundName?: string;
  audit?: boolean;
  nextLabel?: string;
  // Sits at the end of the title row, e.g. on the pinned page.
  pin?: React.ReactNode;
}

function BoutCard({ bout, title, roundName, audit = true, nextLabel, pin }: BoutCardProps) {
  const live = bout.status === "active";
  const [topTone, bottomTone] = pillTones(bout);
  const muted = bout.status === "upcoming";

  return (
    <div
      className={cn(
        "relative rounded-lg bg-card px-3 shadow-md",
        live ? "border-[1.5px] border-accent-green" : "border border-outline",
      )}
    >
      {audit && roundName && <BoutAuditDialog bout={bout} roundName={roundName} />}
      {live && <span className="sr-only">Live</span>}
      <div className="relative flex h-8 items-center justify-center border-b border-outline">
        <p className="text-[11px] text-neutral-secondary">{title}</p>
        {pin && <div className="absolute -right-1.5 z-10">{pin}</div>}
      </div>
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
