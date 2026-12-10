import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/primitives/button";

import { OngoingEventsCard } from "./ongoing-events-card";

export function LandingHero() {
  return (
    <section className="relative isolate overflow-hidden bg-blue-dark text-white">
      {/* Desktop: wave tip lands just left of the content column. */}
      <Image
        src="/brand/backgrounds/landing-blend.svg"
        alt=""
        width={393}
        height={442}
        className="pointer-events-none absolute top-8 left-0 -z-10 h-110.5 w-full max-w-none lg:top-[calc(27rem-(50vw+22rem)*0.649)] lg:right-0 lg:left-auto lg:h-auto lg:w-[calc(50vw+22rem)]"
      />
      {/* Desktop-only turned copy; cut ends sit off-screen. */}
      <Image
        src="/brand/backgrounds/landing-blend.svg"
        alt=""
        width={393}
        height={442}
        className="pointer-events-none absolute top-0 -left-[calc(var(--wave-w)*0.13)] -z-10 hidden h-auto w-(--wave-w) max-w-none rotate-160 [--wave-w:calc(58vw-18.5rem)] lg:block"
      />
      <div className="mx-auto flex w-full max-w-mobile flex-col gap-10 px-4 pt-10 pb-6">
        <div className="flex flex-col gap-4">
          <p className="font-bold text-xs text-accent-green uppercase">Live fencing results</p>
          <h1 className="font-wordmark text-4xl leading-10">
            <span className="block">Every bout.</span>
            <span className="block">Every score.</span>
            <span className="block">Live.</span>
          </h1>
          <p className="text-sm">
            Follow pools, brackets, and results from anywhere in the venue. Scores update bout by
            bout, right on your phone.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Button asChild className="border border-blue-light">
            <Link href="/tournaments">Find a tournament</Link>
          </Button>
          <Button asChild variant="tonal">
            <Link href="/admin">Run your tournament</Link>
          </Button>
        </div>
        <OngoingEventsCard />
      </div>
    </section>
  );
}
