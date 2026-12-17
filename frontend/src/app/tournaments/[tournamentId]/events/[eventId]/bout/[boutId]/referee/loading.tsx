"use client";

import { useParams } from "next/navigation";

import { BackButton } from "@/components/primitives/back-button";

import { ScoreboardSkeleton } from "@/features/scoring/components/scoreboard-skeleton";

// A loading screen receives no params, so the back link reads them from the URL.
export default function RefereeViewPageLoading() {
  const { tournamentId, eventId } = useParams<{ tournamentId: string; eventId: string }>();

  return (
    <div className="flex flex-col gap-6 font-manrope">
      <BackButton href={`/admin/tournaments/${tournamentId}/events/${eventId}/pools`} className="self-start">
        Pools
      </BackButton>
      <ScoreboardSkeleton />
    </div>
  );
}
