"use client";

import AutoFixHighOutlined from "@mui/icons-material/AutoFixHighOutlined";
import { useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { DEMO_TOOLS_ENABLED } from "@/features/demo/demo-tools-enabled";

interface AutofillButtonProps {
  onAutofill: () => void | Promise<void>;
  disabled?: boolean;
  className?: string;
}

export function AutofillButton({ onAutofill, disabled, className }: AutofillButtonProps) {
  const [pending, startTransition] = useTransition();

  if (!DEMO_TOOLS_ENABLED) {
    return null;
  }

  return (
    <Button
      type="button"
      variant="text"
      size="sm"
      className={className}
      disabled={disabled || pending}
      onClick={() => startTransition(async () => onAutofill())}
    >
      <AutoFixHighOutlined aria-hidden />
      Autofill
    </Button>
  );
}
