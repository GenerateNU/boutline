import { useEffect, useRef, useState } from "react";

import { useToast } from "@/components/primitives/toast";
import { COPIED_MS } from "@/features/tournament/constants";

export function useCopyJoinCode(code: string) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      toast({ description: "Couldn't copy the join code" });
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  }

  return { copied, copy };
}
