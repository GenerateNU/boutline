import ArrowForwardOutlined from "@mui/icons-material/ArrowForwardOutlined";
import Link from "next/link";
import { useId } from "react";

import { Button } from "@/components/primitives/button";
import { BoutFencerRow } from "@/features/bout/components/bout-fencer-row";
import { BoutInfoGrid } from "@/features/bout/components/bout-info-grid";
import { BOUT_STATUS_LABELS } from "@/features/bout/components/bout-status-label";
import { PoolBoutDetail } from "@/features/pool/types/pool-bout-detail";

interface BoutCardProps {
  detail: PoolBoutDetail;
  fencersPath: string;
  onShowAll: () => void;
}

export function BoutCard({ detail, fencersPath, onShowAll }: BoutCardProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-[12px] border border-outline bg-card p-4 shadow-sm"
    >
      <div className="flex items-start justify-between">
        <div className="flex flex-col">
          <p className="text-xs font-semibold uppercase text-neutral-secondary">
            Bout {detail.number} of {detail.total}
          </p>
          <h2 id={headingId} className="text-xl font-semibold">
            Pool bout
          </h2>
        </div>
        <Button type="button" variant="text" size="sm" onClick={onShowAll}>
          All bouts
        </Button>
      </div>
      {detail.sides.map((side) => (
        <BoutFencerRow key={side.competitorId} name={side.name} team={side.team} score={side.score} result={side.result} />
      ))}
      <BoutInfoGrid
        cells={[
          { label: "Status", value: BOUT_STATUS_LABELS[detail.status] },
          { label: "Pool", value: detail.poolNumber },
          { label: "Strip", value: detail.strip ?? "–" },
        ]}
      />
      <div className="grid grid-cols-2 gap-3">
        {detail.sides.map((side) => (
          <Button key={side.competitorId} asChild variant="outline" size="sm">
            <Link href={fencersPath}>
              {side.name}
              <ArrowForwardOutlined aria-hidden />
            </Link>
          </Button>
        ))}
      </div>
    </section>
  );
}
