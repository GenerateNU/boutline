"use client";

import ArrowForwardOutlined from "@mui/icons-material/ArrowForwardOutlined";
import Link from "next/link";
import { useEffect, useState } from "react";

import { MockCountry } from "@/app/tournaments/[tournamentId]/_components/mock-country";
import { Button } from "@/components/primitives/button";
import { Loading } from "@/components/primitives/loading";
import { Modal } from "@/components/primitives/modal";
import { StatTile } from "@/components/primitives/stat-tile";
import { StatusBadge } from "@/components/primitives/status-badge";
import { Text } from "@/components/primitives/text";
import { competitorName } from "@/features/competitor/lib/competitor-name";
import { getNextFencerBout, NextFencerBout } from "@/features/competitor/services/getNextFencerBout";
import { tableauRoundName } from "@/lib/tableau-round-name";
import { Competitor } from "@/types/competitor";
import { errorMessage } from "@/utils/error-message";

interface FencerBoutState {
  fencerId: string;
  // Null once loaded means no bout left.
  bout: NextFencerBout | null;
  error: string | null;
}

// Fetched on open; tagged with the fencer so a stale reply never shows.
function useNextFencerBout(fencer: Competitor) {
  const [settled, setSettled] = useState<FencerBoutState | null>(null);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const bout = await getNextFencerBout(fencer.id);
        if (!ignore) {
          setSettled({ fencerId: fencer.id, bout, error: null });
        }
      } catch (caught) {
        if (!ignore) {
          setSettled({ fencerId: fencer.id, bout: null, error: errorMessage(caught) });
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [fencer]);

  return settled?.fencerId === fencer.id ? settled : null;
}

interface FencerBoutDialogProps {
  eventPath: string;
  eventName: string;
  fencer: Competitor;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function FencerBoutDialog({ eventPath, eventName, fencer, open, onOpenChange }: FencerBoutDialogProps) {
  const settled = useNextFencerBout(fencer);
  const bout = settled?.bout;

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={<span className="uppercase">{competitorName(fencer)}</span>}
      description={
        <span className="uppercase">
          {fencer.team || "No club"} &bull; <MockCountry />
        </span>
      }
    >
      {!settled && <Loading className="py-4" />}
      {settled?.error && (
        <p role="alert" className="text-sm text-red-dark">
          {settled.error}
        </p>
      )}
      {settled && !settled.error && !bout && <Text variant="muted">No upcoming bouts</Text>}
      {bout && (
        <>
          <div className="flex items-center gap-3">
            <Text variant="caption" className="min-w-0 truncate uppercase">
              {eventName}
            </Text>
            <StatusBadge status={bout.status === "active" ? "in-progress" : "upcoming"} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {bout.poolNumber !== null ? (
              <StatTile label="Pool" value={bout.poolNumber} />
            ) : (
              <StatTile label="Round" value={tableauRoundName(bout.roundSize ?? 0).boutName} />
            )}
            <StatTile label="Strip" value={bout.strip ?? "TBC"} />
          </div>
          {/* Pool bout: selected on its page. Tableau bout: searched to the fencer. */}
          <Button asChild className="w-full">
            <Link
              href={
                bout.poolId
                  ? `${eventPath}/pooling/${bout.poolId}?bout=${bout.id}`
                  : `${eventPath}/tableau?q=${encodeURIComponent(competitorName(fencer))}`
              }
            >
              Go to bout
              <ArrowForwardOutlined aria-hidden />
            </Link>
          </Button>
        </>
      )}
    </Modal>
  );
}

export { FencerBoutDialog };
