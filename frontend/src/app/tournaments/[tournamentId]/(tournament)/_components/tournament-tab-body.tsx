"use client";

import { usePathname } from "next/navigation";

import { cn } from "cn";

interface TournamentTabBodyProps {
  children: React.ReactNode;
}

// Overview, Fencers and Events leave the column on laptops
function TournamentTabBody({ children }: TournamentTabBodyProps) {
  // Undefined on the Overview, otherwise "fencers" | "clubs" | "events"
  const tab = usePathname().split("/")[3];
  const wide = !tab || tab === "fencers" || tab === "events";

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-mobile flex-col gap-4 px-4 pt-4 pb-20 font-manrope",
        wide && "lg:max-w-none lg:px-10",
      )}
    >
      {children}
    </div>
  );
}

export { TournamentTabBody };
