"use client";

import { useParams } from "next/navigation";

import { BackButton } from "@/components/primitives/back-button";
import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";
import { FencerBrowserSkeleton } from "@/features/competitor/components/fencer-browser-skeleton";

export default function ClubLoading() {
  const { tournamentId, clubName } = useParams<{ tournamentId: string; clubName: string }>();

  return (
    <div className="flex flex-col gap-4">
      <span role="status" className="sr-only">
        Loading club
      </span>
      <BackButton href={`/tournaments/${tournamentId}/clubs`} className="self-start">
        Clubs
      </BackButton>
      <Text as="h2" variant="title" className="uppercase">
        {decodeURIComponent(clubName)}
      </Text>
      <Skeleton className="h-5 w-20" />
      <FencerBrowserSkeleton />
    </div>
  );
}
