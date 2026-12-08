"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { DemoFloatingButton } from "@/features/demo/components/demo-floating-button";
import { DemoSheet } from "@/features/demo/components/demo-sheet";
import { useFloatingPosition } from "@/features/demo/hooks/use-floating-position";
import { tournamentIdFromPath } from "@/features/demo/lib/tournament-id-from-path";

export function DemoLauncher() {
  const pathname = usePathname();
  const router = useRouter();
  const { position, setPosition, resetPosition } = useFloatingPosition();
  const [open, setOpen] = useState(false);

  function navigate(href: string) {
    setOpen(false);
    if (href === pathname) {
      router.refresh();
    } else {
      router.push(href);
    }
  }

  return (
    <>
      <DemoFloatingButton position={position} onPositionChange={setPosition} onOpen={() => setOpen(true)} />
      <DemoSheet
        open={open}
        onOpenChange={setOpen}
        tournamentId={tournamentIdFromPath(pathname)}
        onNavigate={navigate}
        onClose={() => setOpen(false)}
        onResetPosition={resetPosition}
      />
    </>
  );
}
