import { useState } from "react";
import FlagOutlined from "@mui/icons-material/FlagOutlined";

import { Button } from "@/components/primitives/button";
import { ConfirmSleeve } from "@/components/primitives/confirm-sleeve";

interface EndBoutButtonProps {
  // Why ending isn't allowed yet; null when it is.
  blocker: string | null;
  // Who wins if the bout ends now, shown on the confirm sleeve.
  result: string;
  // Filled once a side has reached the winning score; outline while ending short of it.
  decided: boolean;
  onEnd: () => void;
}

export function EndBoutButton({ blocker, result, decided, onEnd }: EndBoutButtonProps) {
  // Armed for one result: a touch that changes who would win disarms it.
  const [armedFor, setArmedFor] = useState<string | null>(null);
  const armed = blocker === null && armedFor === result;

  function tap() {
    if (armed) {
      setArmedFor(null);
      onEnd();
    } else {
      setArmedFor(result);
    }
  }

  return (
    <>
      <Button
        variant={decided ? "filled" : "outline"}
        disabled={blocker !== null}
        onClick={tap}
        onBlur={() => setArmedFor(null)}
        className="relative h-14 w-full touch-manipulation overflow-hidden rounded-xl text-base"
      >
        <span aria-hidden={armed} className="flex items-center gap-2">
          <FlagOutlined />
          End bout
        </span>
        <ConfirmSleeve armed={armed} title="Tap again to end the bout" detail={result} />
      </Button>
      {blocker && <p className="-mt-1 text-center text-xs text-neutral-secondary">{blocker}</p>}
    </>
  );
}
