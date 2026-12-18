import ExpandMoreOutlined from "@mui/icons-material/ExpandMoreOutlined";
import Link from "next/link";

import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/primitives/collapsible";
import { DeleteIconButton } from "@/components/primitives/delete-icon-button";
import { StatusBadge } from "@/components/primitives/status-badge";
import { RefereeAssignment, RefereeAssignmentFencer, RefereeResponse } from "@/features/referee/types/referee";
import { formatTimeLabel } from "@/features/event/lib/event-schedule";
import { tableauRoundName } from "@/features/tableau/lib/tableau-round-name";

function boutStage({ pool_number, round_size }: RefereeAssignment) {
  return pool_number === null && round_size !== null ? tableauRoundName(round_size).name : `Pool ${pool_number}`;
}

function FencerRow({ fencer }: { fencer: RefereeAssignmentFencer }) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-obsidian uppercase">
          {fencer.first_name} {fencer.last_name}
        </p>
        {fencer.club && <p className="truncate text-xs text-neutral-secondary uppercase">{fencer.club}</p>}
      </div>
      <p className="flex h-7 min-w-8 shrink-0 items-center justify-center rounded-md bg-blue-lightest px-2 text-sm font-medium text-blue-dark">
        {fencer.score ?? "-"}
      </p>
    </li>
  );
}

interface AssignmentDetailProps {
  tournamentId: string;
  assignment: RefereeAssignment;
  canManage: boolean;
  onAssign: () => void;
  onUnassign: () => void;
}

function AssignmentDetail({ tournamentId, assignment, canManage, onAssign, onUnassign }: AssignmentDetailProps) {
  const poolHref = `/admin/tournaments/${tournamentId}/events/${assignment.event_id}/pools/${assignment.pool_id}`;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-sm font-semibold text-obsidian uppercase">{assignment.event_name}</p>
        <p className="text-xs text-neutral-secondary">
          {boutStage(assignment)} &middot; Bout {assignment.bout_number} of {assignment.bout_count}
        </p>
      </div>
      <div className="flex flex-col rounded-xl border border-outline bg-card px-3 pt-3 pb-0.5 shadow-sm">
        {assignment.strip && (
          <p className="text-xs font-medium tracking-wide text-neutral-secondary uppercase">{assignment.strip}</p>
        )}
        <ul className="flex flex-col divide-y divide-outline">
          {assignment.fencers.map((fencer) => (
            <FencerRow key={fencer.competitor_id} fencer={fencer} />
          ))}
        </ul>
      </div>
      <div className="flex gap-3">
        {assignment.pool_id && (
          <Button asChild className="flex-1">
            <Link href={poolHref}>View Pool</Link>
          </Button>
        )}
        {canManage && (
          <Button variant="outline" className="flex-1" onClick={onAssign}>
            Reassign
          </Button>
        )}
      </div>
      {canManage && (
        <Button variant="text" className="text-red-dark hover:bg-red-light" onClick={onUnassign}>
          Unassign
        </Button>
      )}
    </div>
  );
}

interface RefereeCardProps {
  tournamentId: string;
  referee: RefereeResponse;
  editing: boolean;
  canManage: boolean;
  onAssign: () => void;
  onUnassign: () => void;
  onRemove: () => void;
}

function RefereeCard({ tournamentId, referee, editing, canManage, onAssign, onUnassign, onRemove }: RefereeCardProps) {
  const name = `${referee.first_name} ${referee.last_name}`;
  const { assignment } = referee;
  // Strips are stored with their word, e.g. "Strip 2".
  const strip = assignment?.strip;
  const time = assignment?.start_time && formatTimeLabel(assignment.start_time);

  return (
    <li>
      <Card className="gap-0 p-0">
        <Collapsible>
          <div className="flex items-center gap-2 p-4">
            <CollapsibleTrigger className="group/referee flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-blue-lighter">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <p className="truncate text-sm text-obsidian uppercase">{name}</p>
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={referee.status} />
                  {(strip || time) && (
                    <p className="text-xs font-medium text-obsidian">
                      {strip}
                      {strip && time && <> &middot; </>}
                      {time}
                    </p>
                  )}
                </div>
              </div>
              <ExpandMoreOutlined
                aria-hidden
                className="size-5 shrink-0 text-neutral-secondary transition-transform group-data-[state=open]/referee:rotate-180"
              />
            </CollapsibleTrigger>
            {editing && <DeleteIconButton label={`Remove ${name}`} onClick={onRemove} />}
          </div>
          <CollapsibleContent>
            <div className="border-t border-outline p-4">
              {assignment ? (
                <AssignmentDetail
                  tournamentId={tournamentId}
                  assignment={assignment}
                  canManage={canManage}
                  onAssign={onAssign}
                  onUnassign={onUnassign}
                />
              ) : (
                <NotAssigned canManage={canManage} onAssign={onAssign} />
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    </li>
  );
}

function NotAssigned({ canManage, onAssign }: { canManage: boolean; onAssign: () => void }) {
  if (!canManage) {
    return <p className="text-sm text-neutral-secondary">Not assigned to a bout.</p>;
  }
  return (
    <Button className="w-full" onClick={onAssign}>
      Assign
    </Button>
  );
}

export { RefereeCard };
