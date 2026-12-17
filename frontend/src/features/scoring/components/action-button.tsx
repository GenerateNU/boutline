import { ComponentProps } from "react";
import { cn } from "cn";

import { Button } from "@/components/primitives/button";

interface ActionButtonProps extends ComponentProps<typeof Button> {
  // Why the action isn't allowed right now: it disables the button and shows under it.
  blocker?: string | null;
}

export function ActionButton({ blocker, disabled, className, ...props }: ActionButtonProps) {
  return (
    <>
      <Button
        disabled={disabled || Boolean(blocker)}
        className={cn("h-14 w-full touch-manipulation rounded-xl text-base", className)}
        {...props}
      />
      {blocker && <p className="-mt-1 text-center text-xs text-neutral-secondary">{blocker}</p>}
    </>
  );
}
