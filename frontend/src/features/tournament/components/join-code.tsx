"use client";

import { useEffect, useRef, useState } from "react";
import CheckOutlined from "@mui/icons-material/CheckOutlined";
import ContentCopyOutlined from "@mui/icons-material/ContentCopyOutlined";

import { Button } from "@/components/primitives/button";
import { IconSwap } from "@/components/primitives/icon-swap";
import { useToast } from "@/components/primitives/toast";
import { COPIED_MS } from "@/features/tournament/constants";

interface JoinCodeProps {
  code: string;
}

export function JoinCode({ code }: JoinCodeProps) {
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

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-neutral-secondary">Join code</span>
      <span className="font-mono text-sm font-semibold tracking-widest text-obsidian">{code}</span>
      <Button
        type="button"
        variant="text"
        size="icon"
        className="size-8 text-neutral-secondary"
        aria-label="Copy join code"
        onClick={copy}
      >
        <IconSwap
          active={copied}
          icon={<ContentCopyOutlined aria-hidden />}
          activeIcon={<CheckOutlined aria-hidden />}
        />
      </Button>
      <span role="status" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </div>
  );
}
