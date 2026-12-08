"use client";

import { useParams } from "next/navigation";

import { BackButton } from "@/components/primitives/back-button";
import { Text } from "@/components/primitives/text";

export default function NewEventLoading() {
  const { tournamentId } = useParams<{ tournamentId: string }>();

  return (
    <div className="flex flex-col gap-2 font-manrope">
      <span role="status" className="sr-only">
        Loading
      </span>
      <BackButton href={`/admin/tournaments/${tournamentId}/events`} className="self-start">
        Events
      </BackButton>
      <Text as="h1" variant="title">
        Add Event
      </Text>
    </div>
  );
}
