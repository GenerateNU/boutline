"use client";

import CheckOutlined from "@mui/icons-material/CheckOutlined";
import ContentCopyOutlined from "@mui/icons-material/ContentCopyOutlined";

import { Button } from "@/components/primitives/button";
import { IconSwap } from "@/components/primitives/icon-swap";

import { useCopyJoinCode } from "@/features/tournament/hooks/use-copy-join-code";

interface JoinCodeProps {
  code: string;
}

export function JoinCode({ code }: JoinCodeProps) {
  const { copied, copy } = useCopyJoinCode(code);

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
