"use client";

import CompareArrowsOutlined from "@mui/icons-material/CompareArrowsOutlined";
import UndoOutlined from "@mui/icons-material/UndoOutlined";

import { Text } from "@/components/primitives/text";
import { DEMO_TOOLS_ENABLED } from "@/features/demo/demo-tools-enabled";
import { ScoreHistory } from "@/features/scoring/components/score-history";

import { useBoutClock } from "../_hooks/use-bout-clock";
import { useBoutScoring } from "../_hooks/use-bout-scoring";
import { ScoringAction } from "../_types/scoring-state";
import { doubleTouchBlocker, endBlocker } from "../action-blockers";
import { competitorIdsOf, winnerFirst } from "../tally-helper";

import { ActionButton } from "./action-button";
import { AutoplayControl } from "./autoplay-control";
import { BoutClock } from "./bout-clock";
import { EndBoutButton } from "./end-bout-button";
import { PhaseHeader } from "./phase-header";
import { ScorePanel } from "./score-panel";
import { ScoreboardSkeleton } from "./scoreboard-skeleton";
import { StartOvertimeButton } from "./start-overtime-button";

interface ScoreboardProps {
  boutId: string;
  eventId: string;
}

export function Scoreboard({ boutId, eventId }: ScoreboardProps) {
  // TODO: restore the referee gate once the fallback scorer is removed.
  // const { matchup, error, canScore, canUndo, locked, tally, touch, undo } = useBoutScoring(boutId);
  const { matchup, error, phase, tally, starting, startingOvertime, saving, canUndo, history, cardsOf, submit } =
    useBoutScoring(boutId, eventId);
  const clock = useBoutClock(boutId, matchup?.bout);

  if (!matchup || !tally || !phase) {
    if (error) {
      return (
        <Text role="alert" variant="muted">
          {error}
        </Text>
      );
    }
    return <ScoreboardSkeleton />;
  }

  const { bout } = matchup;
  const names = new Map(
    matchup.competitors.map(({ id, firstName, lastName }) => [id, `${firstName} ${lastName}`]),
  );
  const nameOf = (competitorId: string) => names.get(competitorId) ?? "Unknown fencer";
  const competitorIds = competitorIdsOf(bout);
  const advantageId = bout.advantage_competitor_id;
  const inOvertime = bout.overtime_started_at !== null;
  // A bout with no saved choice (opened directly, or from before choices were saved) is
  // taken to be timed if its clock has run.
  const keepingTime = bout.referee_mode ? bout.referee_mode === "timed" : bout.clock_elapsed_ms > 0;
  const timeLeft = keepingTime && clock.remainingMs > 0;
  const tied = tally.scores[0] === tally.scores[1];
  const leader = tally.leaderId ?? competitorIds[0];
  const [leading, trailing] = winnerFirst(tally.scores, competitorIds, leader);
  const endResult =
    inOvertime && tied && advantageId
      ? `${nameOf(advantageId)} wins on priority,\u00A0${leading}\u00A0-\u00A0${trailing}.`
      : `${nameOf(leader)} wins\u00A0${leading}\u00A0-\u00A0${trailing}.`;

  // Touches, cards, overtime and the end are all given at a halt, and the clock stops at every halt.
  function submitAtHalt(action: ScoringAction) {
    clock.stop();
    submit(action);
  }

  return (
    <>
      <section className="flex flex-col gap-4">
        <Text variant="caption" className="uppercase">
          First to {bout.points_to_win}
        </Text>
        {keepingTime && phase.kind !== "over" && (
          <BoutClock
            clock={clock}
            canRun={phase.kind === "scoring"}
            canAdjust={phase.kind === "scoring" || phase.kind === "decided"}
          />
        )}
        <PhaseHeader
          phase={phase}
          scores={tally.scores}
          competitorIds={competitorIds}
          starting={starting}
          advantageName={inOvertime && advantageId ? nameOf(advantageId) : null}
          nameOf={nameOf}
          onStart={() => submit({ kind: "start" })}
        />
        <div className="grid grid-cols-2 gap-3">
          {matchup.competitors.map(({ id, team }, side) => (
            <ScorePanel
              key={id}
              name={nameOf(id)}
              team={team}
              score={tally.scores[side]}
              cards={cardsOf(id)}
              scoringClosed={phase.kind !== "scoring"}
              advantage={inOvertime && id === advantageId}
              // TODO: restore the referee gate once the fallback scorer is removed.
              // disabled={!canScore}
              onTouch={() => submitAtHalt({ kind: "touch", competitorId: id })}
              onCard={(card) => submitAtHalt({ kind: "card", card, competitorId: id })}
            />
          ))}
        </div>
        {phase.kind === "scoring" && matchup.weapon === "epee" && (
          <ActionButton
            variant="outline"
            blocker={doubleTouchBlocker(tally.scores, bout.points_to_win, inOvertime)}
            onClick={() => submitAtHalt({ kind: "double" })}
          >
            <CompareArrowsOutlined />
            Double touch
          </ActionButton>
        )}
        {phase.kind === "scoring" && tied && !inOvertime && (
          <StartOvertimeButton
            blocker={timeLeft ? "Overtime starts once time runs out." : null}
            score={tally.scores[0]}
            pending={startingOvertime}
            onStart={() => submitAtHalt({ kind: "overtime" })}
          />
        )}
        {(phase.kind === "scoring" || phase.kind === "decided") && (
          <>
            <ActionButton variant="outline" disabled={!canUndo} onClick={() => submit({ kind: "undo" })}>
              <UndoOutlined />
              Undo last action
            </ActionButton>
            <EndBoutButton
              blocker={endBlocker({ decided: phase.kind === "decided", tied, inOvertime, timeLeft })}
              result={endResult}
              decided={phase.kind === "decided"}
              onEnd={() => submitAtHalt({ kind: "end" })}
            />
          </>
        )}
        {DEMO_TOOLS_ENABLED && (
          <AutoplayControl
            phase={phase}
            saving={saving}
            error={error}
            competitorIds={competitorIds}
            refereeMode={bout.referee_mode}
            timed={keepingTime}
            clock={clock}
            onStart={() => submit({ kind: "start" })}
            onTouch={(competitorId) => submitAtHalt({ kind: "touch", competitorId })}
            onEnd={() => submit({ kind: "end" })}
          />
        )}
        {/* TODO: restore the referee gate once the fallback scorer is removed.
        {!canScore && (
          <Text variant="muted">Assign a referee to this bout before scoring.</Text>
        )} */}
        {error && (
          <p role="alert" className="text-sm text-red-dark">
            {error}
          </p>
        )}
      </section>
      <ScoreHistory rows={history} nameOf={nameOf} />
    </>
  );
}
