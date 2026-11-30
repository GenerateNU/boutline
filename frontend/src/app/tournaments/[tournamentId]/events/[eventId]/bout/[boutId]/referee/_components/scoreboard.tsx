"use client";

import { Section } from "@/components/primitives/section";

import { useBoutClock } from "../_hooks/use-bout-clock";
import { useBoutScoring } from "../_hooks/use-bout-scoring";
import { ClockMode } from "../_types/clock-mode";
import { endBlocker } from "../end-rule";
import { competitorIdsOf, winnerFirst } from "../tally-helper";

import { BoutClock } from "./bout-clock";
import { PhaseControls } from "./phase-controls";
import { PhaseHeader } from "./phase-header";
import { ScoreHistory } from "./score-history";
import { ScorePanel } from "./score-panel";
import { ScoreboardSkeleton } from "./scoreboard-skeleton";

// Bouts created without a limit get the pool-bout default the server uses (§11).
const DEFAULT_TIME_LIMIT_SECONDS = 180;

interface ScoreboardProps {
  boutId: string;
  // The referee's choice from the bout card; null when the screen was opened directly.
  clockMode: ClockMode | null;
}

export function Scoreboard({ boutId, clockMode }: ScoreboardProps) {
  // TODO: restore the referee gate once the fallback scorer is removed.
  // const { matchup, error, canScore, canUndo, locked, tally, touch, undo } = useBoutScoring(boutId);
  const {
    matchup,
    error,
    phase,
    starting,
    timingFailed,
    canUndo,
    tally,
    history,
    cardsOf,
    start,
    touch,
    card,
    undo,
    end,
  } = useBoutScoring(boutId, clockMode);
  const clock = useBoutClock(
    boutId,
    matchup?.bout.time_limit_seconds ?? DEFAULT_TIME_LIMIT_SECONDS,
    matchup?.bout.clock_elapsed_ms ?? 0,
  );

  if (!matchup || !tally || !phase) {
    if (error) {
      return (
        <Section title="Referee view">
          <p role="alert" className="text-sm text-muted-foreground">
            {error}
          </p>
        </Section>
      );
    }
    return <ScoreboardSkeleton />;
  }

  const names = new Map(
    matchup.competitors.map(({ id, firstName, lastName }) => [id, `${firstName} ${lastName}`]),
  );
  const nameOf = (competitorId: string) => names.get(competitorId) ?? "Unknown fencer";
  const competitorIds = competitorIdsOf(matchup.bout);
  // The choice made now wins, then the one saved on the bout. A bout from before choices
  // were saved is taken to be timed if its clock has run.
  const keepingTime = clockMode ? clockMode === "on" : (matchup.bout.timed ?? matchup.bout.clock_elapsed_ms > 0);
  const leader = tally.leaderId ?? competitorIds[0];
  const blocker = endBlocker({ phase, scores: tally.scores, timed: keepingTime, timeUp: clock.remainingMs === 0 });
  const [leading, trailing] = winnerFirst(tally.scores, competitorIds, leader);
  const earlyResult = phase.kind === "scoring" ? `${nameOf(leader)} wins ${leading} - ${trailing}.` : null;

  return (
    <>
      <Section title="Referee view">
        <p className="text-xs text-muted-foreground">First to {matchup.bout.points_to_win}</p>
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
          <p className="text-sm text-muted-foreground">
            Assign a referee to this bout before scoring.
          </p>
        )} */}
        {timingFailed && (
          <p role="alert" className="text-sm text-destructive">
            The clock choice couldn&apos;t be saved, so reopening this bout may not remember it.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </Section>
      <ScoreHistory rows={history} nameOf={nameOf} />
    </>
  );
}
