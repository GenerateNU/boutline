import { useState } from "react";
import FlagOutlined from "@mui/icons-material/FlagOutlined";

import { ConfirmSleeve } from "@/components/primitives/confirm-sleeve";

import { ActionButton } from "./action-button";

interface EndBoutButtonProps {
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
    <ActionButton
      variant={decided ? "filled" : "outline"}
      blocker={blocker}
      onClick={tap}
      onBlur={() => setArmedFor(null)}
      className="relative overflow-hidden"
    >
      <span aria-hidden={armed} className="flex items-center gap-2">
        <FlagOutlined />
        End bout
      </span>
      <ConfirmSleeve armed={armed} title="Tap again to end the bout" detail={result} />
    </ActionButton>
  );
}
