"use client";

import { Text } from "@/components/primitives/text";

import { useBoutClock } from "../_hooks/use-bout-clock";
import { useBoutScoring } from "../_hooks/use-bout-scoring";
import { endBlocker } from "../end-rule";
import { OVERTIME_SECONDS, overtimeBlocker } from "../overtime-rule";
import { competitorIdsOf, winnerFirst } from "../tally-helper";

import { AdvantageBanner } from "./advantage-banner";
import { BoutClock } from "./bout-clock";
import { DoubleTouchButton } from "./double-touch-button";
import { PhaseControls } from "./phase-controls";
import { PhaseHeader } from "./phase-header";
import { RefereeHeader } from "./referee-header";
import { ScoreHistory } from "./score-history";
import { ScorePanel } from "./score-panel";
import { ScoreboardSkeleton } from "./scoreboard-skeleton";
import { StartOvertimeButton } from "./start-overtime-button";

// Bouts created without a limit get the pool-bout default the server uses (§11).
const DEFAULT_TIME_LIMIT_SECONDS = 180;

interface ScoreboardProps {
  boutId: string;
  eventId: string;
}

export function Scoreboard({ boutId, eventId }: ScoreboardProps) {
  // TODO: restore the referee gate once the fallback scorer is removed.
  // const { matchup, error, canScore, canUndo, locked, tally, touch, undo } = useBoutScoring(boutId);
  const {
    matchup,
    error,
    phase,
    starting,
    canUndo,
    tally,
    canDoubleTouch,
    doubleTouchBlocker,
    advantageId,
    inOvertime,
    startingOvertime,
    history,
    cardsOf,
    start,
    touch,
    doubleTouch,
    card,
    undo,
    startOvertime,
    end,
  } = useBoutScoring(boutId, eventId);
  const clock = useBoutClock(
    boutId,
    matchup?.bout.overtime_started_at ? OVERTIME_SECONDS : (matchup?.bout.time_limit_seconds ?? DEFAULT_TIME_LIMIT_SECONDS),
    matchup?.bout.clock_elapsed_ms ?? 0,
    matchup?.bout.overtime_started_at ?? null,
  );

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

  const names = new Map(
    matchup.competitors.map(({ id, firstName, lastName }) => [id, `${firstName} ${lastName}`]),
  );
  const nameOf = (competitorId: string) => names.get(competitorId) ?? "Unknown fencer";
  const competitorIds = competitorIdsOf(matchup.bout);
  // A bout with no saved choice (opened directly, or from before choices were saved) is
  // taken to be timed if its clock has run.
  const mode = matchup.bout.referee_mode;
  const keepingTime = mode ? mode === "timed" : matchup.bout.clock_elapsed_ms > 0;
  const leader = tally.leaderId ?? competitorIds[0];
  const timeUp = clock.remainingMs === 0;
  const blocker = endBlocker({
    phase,
    scores: tally.scores,
    timed: keepingTime,
    timeUp,
    inOvertime,
  });
  const [leading, trailing] = winnerFirst(tally.scores, competitorIds, leader);
  const tied = tally.scores[0] === tally.scores[1];
  const canStartOvertime = phase.kind === "scoring" && !inOvertime && tied;
  const overtimeHint = overtimeBlocker({ scores: tally.scores, timed: keepingTime, timeUp });
  let earlyResult: string | null = null;
  if (phase.kind === "scoring") {
    earlyResult =
      inOvertime && tied && advantageId
        ? `${nameOf(advantageId)} wins on priority, ${leading} - ${trailing}.`
        : `${nameOf(leader)} wins ${leading} - ${trailing}.`;
  }
  const overtimeBanner =
    inOvertime && advantageId && (phase.kind === "scoring" || phase.kind === "decided") ? (
      <AdvantageBanner advantageName={nameOf(advantageId)} />
    ) : null;

  return (
    <>
      <section className="flex flex-col gap-4">
        <RefereeHeader pointsToWin={matchup.bout.points_to_win} />
        {keepingTime && phase.kind !== "over" && (
          <BoutClock
            remainingMs={clock.remainingMs}
            limitMs={clock.limitMs}
            running={clock.running}
            saveFailed={clock.saveFailed}
            canRun={phase.kind === "scoring"}
            canAdjust={phase.kind === "scoring" || phase.kind === "decided"}
            onStart={clock.start}
            onStop={clock.stop}
            onSetRemaining={clock.setRemaining}
            onAddRemaining={clock.addRemaining}
          />
        )}
        {overtimeBanner}
        <PhaseHeader
          phase={phase}
          scores={tally.scores}
          competitorIds={competitorIds}
          starting={starting}
          nameOf={nameOf}
          onStart={start}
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
              // Touches and cards are given at a halt, and the clock stops at every halt.
              onTouch={() => {
                clock.stop();
                touch(id);
              }}
              onCard={(kind) => {
                clock.stop();
                card(id, kind);
              }}
            />
          ))}
        </div>
        {canDoubleTouch && phase.kind === "scoring" && (
          <DoubleTouchButton
            blocker={doubleTouchBlocker}
            onDoubleTouch={() => {
              clock.stop();
              doubleTouch();
            }}
          />
        )}
        {canStartOvertime && (
          <StartOvertimeButton
            blocker={overtimeHint}
            score={tally.scores[0]}
            pending={startingOvertime}
            onStart={() => {
              clock.stop();
              startOvertime();
            }}
          />
        )}
        <PhaseControls
          phase={phase}
          canUndo={canUndo}
          endBlocker={blocker}
          earlyResult={earlyResult}
          onEnd={() => {
            clock.stop();
            end();
          }}
          onUndo={undo}
        />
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
