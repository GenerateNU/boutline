"use client";

import { useState } from "react";

import { Section } from "@/components/primitives/section";

import { useBoutClock } from "../_hooks/use-bout-clock";
import { useBoutScoring } from "../_hooks/use-bout-scoring";
import { competitorIdsOf } from "../tally-helper";

import { BoutClock } from "./bout-clock";
import { PhaseControls } from "./phase-controls";
import { PhaseHeader } from "./phase-header";
import { ScoreHistory } from "./score-history";
import { ScorePanel } from "./score-panel";
import { ScoreboardSkeleton } from "./scoreboard-skeleton";
import { TimekeepingToggle } from "./timekeeping-toggle";

// Bouts created without a limit get the pool-bout default the server uses (§11).
const DEFAULT_TIME_LIMIT_SECONDS = 180;

interface ScoreboardProps {
  boutId: string;
}

export function Scoreboard({ boutId }: ScoreboardProps) {
  // TODO: restore the referee gate once the fallback scorer is removed.
  // const { matchup, error, canScore, canUndo, locked, tally, touch, undo } = useBoutScoring(boutId);
  const {
    matchup,
    error,
    phase,
    starting,
    canUndo,
    tally,
    history,
    confirmedBy,
    cardsOf,
    start,
    touch,
    card,
    undo,
    confirm,
  } = useBoutScoring(boutId);
  // Null until the referee flips the toggle: a bout whose clock has already run opens with it on.
  const [keepTimeChoice, setKeepTimeChoice] = useState<boolean | null>(null);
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
  const keepingTime = keepTimeChoice ?? matchup.bout.clock_elapsed_ms > 0;

  return (
    <>
      <Section title="Referee view">
        <p className="text-xs text-muted-foreground">First to {matchup.bout.points_to_win}</p>
        {phase.kind !== "over" && (
          <TimekeepingToggle
            checked={keepingTime}
            onCheckedChange={(checked) => {
              clock.stop();
              setKeepTimeChoice(checked);
            }}
          />
        )}
        {keepingTime && phase.kind !== "over" && (
          <BoutClock
            remainingMs={clock.remainingMs}
            limitMs={clock.limitMs}
            running={clock.running}
            saveFailed={clock.saveFailed}
            canRun={phase.kind === "scoring"}
            canAdjust={phase.kind === "scoring" || phase.kind === "confirming"}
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
          competitorIds={competitorIds}
          confirmedBy={confirmedBy}
          canUndo={canUndo}
          nameOf={nameOf}
          onConfirm={confirm}
          onUndo={undo}
        />
        {/* TODO: restore the referee gate once the fallback scorer is removed.
        {!canScore && (
          <p className="text-sm text-muted-foreground">
            Assign a referee to this bout before scoring.
          </p>
        )} */}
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
